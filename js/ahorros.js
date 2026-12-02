// Proyectos de ahorro y sus aportes en tiempo real, más la migración de los datos de Brazil 2027.

import { db, TIMESTAMP } from './firebase.js';
import { INTEGRANTES, META_BRAZIL_POR_DEFECTO, PROYECTO_ORIGEN } from './constantes.js';

export const estado = {
    cargado: false,
    proyectos: [],
    aportes: [],
    crudoAportes: {},
    metaOrigen: null,
};

let escuchas = [];

export function iniciar(alCambiar, alFallar) {
    detener();
    const refProyectos = db.ref('proyectos');
    const refAportes = db.ref('ahorros');
    const refMeta = db.ref('configuracion/valor_meta');
    const pendientes = new Set(['proyectos', 'ahorros']);

    const listo = (nombre) => {
        pendientes.delete(nombre);
        estado.cargado = pendientes.size === 0;
        alCambiar();
    };

    const proyectosCambiaron = (instantanea) => {
        const crudo = instantanea.val() || {};
        estado.proyectos = Object.keys(crudo)
            .map((id) => ({ id, ...crudo[id] }))
            .sort((a, b) => (a.created_at || 0) - (b.created_at || 0));
        listo('proyectos');
    };
    const aportesCambiaron = (instantanea) => {
        const crudo = instantanea.val() || {};
        estado.crudoAportes = crudo;
        estado.aportes = Object.keys(crudo)
            .map((id) => ({ id, ...crudo[id] }))
            .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
        listo('ahorros');
    };
    const metaCambio = (instantanea) => {
        const valor = instantanea.val();
        estado.metaOrigen = valor > 0 ? valor : null;
        alCambiar();
    };

    refProyectos.on('value', proyectosCambiaron, alFallar);
    refAportes.on('value', aportesCambiaron, alFallar);
    refMeta.on('value', metaCambio, () => {});
    escuchas = [[refProyectos, proyectosCambiaron], [refAportes, aportesCambiaron], [refMeta, metaCambio]];
}

export function detener() {
    escuchas.forEach(([ref, fn]) => ref.off('value', fn));
    escuchas = [];
    estado.cargado = false;
    estado.proyectos = [];
    estado.aportes = [];
}

export const proyectoPorId = (id) => estado.proyectos.find((p) => p.id === id);
export const aportesDe = (idProyecto) => estado.aportes.filter((a) => a.proyecto_id === idProyecto);

const tope = (valor) => Math.min(Math.max(valor, 0), 100);

// Metas y avance de un proyecto. En modo compartido la cuota de cada uno sale de su porcentaje.
export function resumen(proyecto) {
    const aportes = aportesDe(proyecto.id);
    const totales = Object.fromEntries(INTEGRANTES.map((n) => [n, 0]));
    let total = 0;
    for (const aporte of aportes) {
        if (Object.hasOwn(totales, aporte.nombre)) {
            totales[aporte.nombre] += aporte.monto;
            total += aporte.monto;
        }
    }
    const compartido = proyecto.modo === 'total_compartido';
    const metaGlobal = compartido ? proyecto.meta : proyecto.meta * INTEGRANTES.length;
    const cuota = (nombre) => (compartido ? (proyecto.meta * (proyecto.reparto?.[nombre] ?? 0)) / 100 : proyecto.meta);
    return {
        total,
        metaGlobal,
        faltan: Math.max(metaGlobal - total, 0),
        porcentaje: tope(metaGlobal > 0 ? (total / metaGlobal) * 100 : 0),
        personas: INTEGRANTES.map((nombre) => {
            const meta = cuota(nombre);
            return {
                nombre,
                total: totales[nombre],
                meta,
                reparto: compartido ? (proyecto.reparto?.[nombre] ?? 0) : null,
                porcentaje: tope(meta > 0 ? (totales[nombre] / meta) * 100 : 0),
            };
        }),
    };
}

/* ---------- Proyectos ---------- */

function datosProyecto({ nombre, icono, modo, meta, reparto }) {
    const datos = { nombre, icono, modo, meta };
    if (modo === 'total_compartido') datos.reparto = reparto;
    return datos;
}

export const crearProyecto = (datos, creadoPor) =>
    db.ref('proyectos').push().set({ ...datosProyecto(datos), estado: 'activo', creado_por: creadoPor, created_at: TIMESTAMP });

// Reescribe solo los campos editables; si el modo deja de ser compartido se quita el reparto.
export const editarProyecto = (id, datos) =>
    db.ref('proyectos/' + id).update({ ...datosProyecto(datos), reparto: datos.modo === 'total_compartido' ? datos.reparto : null });

export const cambiarEstadoProyecto = (id, nuevoEstado) => db.ref('proyectos/' + id).update({ estado: nuevoEstado });

/* ---------- Aportes ---------- */

export const crearAporte = (idProyecto, nombre, monto) =>
    db.ref('ahorros').push().set({ nombre, monto, created_at: TIMESTAMP, proyecto_id: idProyecto });

export const editarAporte = (id, monto) => db.ref('ahorros/' + id).update({ monto });

export const eliminarAporte = (id) => db.ref('ahorros/' + id).remove();

/* ---------- Migración de Brazil 2027 ---------- */

export const aportesSinProyecto = () => estado.aportes.filter((a) => !a.proyecto_id);

// Hace falta migrar mientras existan aportes sin proyecto y todavía no exista el proyecto de origen.
export const hayQueMigrar = () => aportesSinProyecto().length > 0 && !proyectoPorId(PROYECTO_ORIGEN.id);

// Copia de seguridad con exactamente lo que se va a tocar. La descarga el navegador, no se guarda en la nube.
export function respaldoJson() {
    return JSON.stringify({
        generado: new Date().toISOString(),
        ahorros: estado.crudoAportes,
        configuracion: { valor_meta: estado.metaOrigen },
    }, null, 2);
}

// Una sola escritura atómica: crea el proyecto y etiqueta cada aporte. Si algo falla, no cambia nada.
export function migrar(creadoPor) {
    const cambios = {
        ['proyectos/' + PROYECTO_ORIGEN.id]: {
            nombre: PROYECTO_ORIGEN.nombre,
            icono: PROYECTO_ORIGEN.icono,
            modo: 'por_persona',
            meta: estado.metaOrigen || META_BRAZIL_POR_DEFECTO,
            estado: 'activo',
            creado_por: creadoPor,
            created_at: TIMESTAMP,
        },
    };
    for (const aporte of aportesSinProyecto()) cambios[`ahorros/${aporte.id}/proyecto_id`] = PROYECTO_ORIGEN.id;
    return db.ref().update(cambios);
}

// Pendientes y categorías de la familia en tiempo real, con filtros, orden y fechas de vencimiento.

import { db, TIMESTAMP } from './firebase.js';
import { CATEGORIAS_INICIALES } from './constantes.js';

export const estado = { cargado: false, categorias: [], pendientes: [] };

export const FILTROS_VACIOS = { texto: '', categoria: '', prioridad: '', responsable: '', orden: 'vencimiento' };
export const filtros = { ...FILTROS_VACIOS };

const PESO_PRIORIDAD = { alta: 0, media: 1, baja: 2 };
export const PRIORIDADES = [
    { valor: 'alta', nombre: 'Alta', color: 'rojo' },
    { valor: 'media', nombre: 'Media', color: 'ambar' },
    { valor: 'baja', nombre: 'Baja', color: 'azul' },
];

let escuchas = [];
let sembrando = false;

export function iniciar(alCambiar, alFallar) {
    detener();
    const refCategorias = db.ref('categorias');
    const refPendientes = db.ref('pendientes');
    const pendientes = new Set(['categorias', 'pendientes']);

    const listo = (nombre) => {
        pendientes.delete(nombre);
        estado.cargado = pendientes.size === 0;
        alCambiar();
    };
    const categoriasCambiaron = (instantanea) => {
        const crudo = instantanea.val() || {};
        estado.categorias = Object.keys(crudo)
            .map((id) => ({ id, ...crudo[id] }))
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        sembrarSiHaceFalta(instantanea.exists(), alFallar);
        listo('categorias');
    };
    const pendientesCambiaron = (instantanea) => {
        const crudo = instantanea.val() || {};
        estado.pendientes = Object.keys(crudo).map((id) => ({ id, ...crudo[id] }));
        listo('pendientes');
    };

    refCategorias.on('value', categoriasCambiaron, alFallar);
    refPendientes.on('value', pendientesCambiaron, alFallar);
    escuchas = [[refCategorias, categoriasCambiaron], [refPendientes, pendientesCambiaron]];
}

export function detener() {
    escuchas.forEach(([ref, fn]) => ref.off('value', fn));
    escuchas = [];
    estado.cargado = false;
    estado.categorias = [];
    estado.pendientes = [];
}

// La primera vez no hay categorías: se crean las iniciales con ids fijos, así dos personas a la vez no duplican.
function sembrarSiHaceFalta(hayCategorias, alFallar) {
    if (hayCategorias || sembrando) return;
    sembrando = true;
    const cambios = {};
    for (const c of CATEGORIAS_INICIALES) cambios[`categorias/${c.id}`] = { nombre: c.nombre, created_at: TIMESTAMP };
    db.ref().update(cambios).catch(alFallar).finally(() => { sembrando = false; });
}

export const categoriaPorId = (id) => estado.categorias.find((c) => c.id === id);
export const nombreCategoria = (id) => categoriaPorId(id)?.nombre ?? 'Sin categoría';
export const activos = () => estado.pendientes.filter((p) => p.estado !== 'completado');
export const completados = () => estado.pendientes.filter((p) => p.estado === 'completado');

/* ---------- Fechas ---------- */

const MS_DIA = 86400000;

function fechaLocal(texto) {
    const [a, m, d] = texto.split('-').map(Number);
    return new Date(a, m - 1, d);
}

function hoyLocal() {
    const ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

export function fechaCorta(texto) {
    const fecha = fechaLocal(texto);
    const opciones = { day: 'numeric', month: 'short' };
    if (fecha.getFullYear() !== new Date().getFullYear()) opciones.year = 'numeric';
    return fecha.toLocaleDateString('es-CO', opciones).replace('.', '').replaceAll(' de ', ' ');
}

// Vencido en rojo; hoy o dentro de 3 días en ámbar; el resto normal.
export function vencimiento(texto) {
    if (!texto) return { tipo: 'sin', texto: 'Sin fecha' };
    const dias = Math.round((fechaLocal(texto) - hoyLocal()) / MS_DIA);
    const corta = fechaCorta(texto);
    if (dias < 0) return { tipo: 'vencido', texto: `${corta} · vencido` };
    if (dias === 0) return { tipo: 'pronto', texto: `${corta} · hoy` };
    if (dias === 1) return { tipo: 'pronto', texto: `${corta} · mañana` };
    if (dias <= 3) return { tipo: 'pronto', texto: `${corta} · en ${dias} días` };
    return { tipo: 'normal', texto: corta };
}

/* ---------- Filtros y orden ---------- */

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function hayFiltros() {
    return Boolean(filtros.texto || filtros.categoria || filtros.prioridad || filtros.responsable);
}

export function restablecerFiltros() {
    Object.assign(filtros, FILTROS_VACIOS);
}

export function activosFiltrados() {
    const texto = normalizar(filtros.texto.trim());
    const lista = activos().filter((p) =>
        (!filtros.categoria || p.categoria_id === filtros.categoria)
        && (!filtros.prioridad || p.prioridad === filtros.prioridad)
        && (!filtros.responsable || p.responsable === filtros.responsable)
        && (!texto || normalizar(p.descripcion).includes(texto) || normalizar(p.justificacion).includes(texto)));

    const porFecha = (a, b) => (a.fecha_limite || '9999-12-31').localeCompare(b.fecha_limite || '9999-12-31');
    const porPrioridad = (a, b) => PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad];
    const criterios = {
        vencimiento: (a, b) => porFecha(a, b) || porPrioridad(a, b),
        categoria: (a, b) => nombreCategoria(a.categoria_id).localeCompare(nombreCategoria(b.categoria_id), 'es') || porFecha(a, b),
        prioridad: (a, b) => porPrioridad(a, b) || porFecha(a, b),
        recientes: (a, b) => (b.created_at || 0) - (a.created_at || 0),
    };
    return lista.sort(criterios[filtros.orden] ?? criterios.vencimiento);
}

// Los pendientes activos más urgentes, sin tener en cuenta los filtros de la pantalla Pendientes.
export function proximos(cantidad) {
    const porFecha = (a, b) => (a.fecha_limite || '9999-12-31').localeCompare(b.fecha_limite || '9999-12-31');
    return activos().sort((a, b) => porFecha(a, b) || PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad]).slice(0, cantidad);
}

// Lo más reciente primero.
export const completadosOrdenados = () => completados().sort((a, b) => (b.completado_at || 0) - (a.completado_at || 0));

/* ---------- Operaciones sobre pendientes ---------- */

function camposEditables({ descripcion, justificacion, categoria_id, prioridad, responsable }) {
    return { descripcion, justificacion, categoria_id, prioridad, responsable };
}

export function crearPendiente(datos, registradoPor) {
    const nuevo = {
        ...camposEditables(datos),
        registrado_por: registradoPor,
        estado: 'pendiente',
        created_at: TIMESTAMP,
        updated_at: TIMESTAMP,
    };
    if (datos.fecha_limite) nuevo.fecha_limite = datos.fecha_limite;
    return db.ref('pendientes').push().set(nuevo);
}

export const editarPendiente = (id, datos) =>
    db.ref('pendientes/' + id).update({ ...camposEditables(datos), fecha_limite: datos.fecha_limite || null, updated_at: TIMESTAMP });

export const completarPendiente = (id, completadoPor) =>
    db.ref('pendientes/' + id).update({ estado: 'completado', completado_por: completadoPor, completado_at: TIMESTAMP, updated_at: TIMESTAMP });

export const reabrirPendiente = (id) =>
    db.ref('pendientes/' + id).update({ estado: 'pendiente', completado_por: null, completado_at: null, updated_at: TIMESTAMP });

export const eliminarPendiente = (id) => db.ref('pendientes/' + id).remove();

/* ---------- Categorías ---------- */

export const usosDeCategoria = (id) => estado.pendientes.filter((p) => p.categoria_id === id).length;

const existeNombre = (nombre, exceptoId) =>
    estado.categorias.some((c) => c.id !== exceptoId && normalizar(c.nombre) === normalizar(nombre));

export function crearCategoria(nombre) {
    if (existeNombre(nombre)) throw new Error('Ya existe una categoría con ese nombre.');
    return db.ref('categorias').push().set({ nombre, created_at: TIMESTAMP });
}

export function renombrarCategoria(id, nombre) {
    if (existeNombre(nombre, id)) throw new Error('Ya existe una categoría con ese nombre.');
    return db.ref('categorias/' + id).update({ nombre });
}

// Las reglas no pueden contar usos, por eso se comprueba aquí. Siempre debe quedar al menos una categoría.
export function eliminarCategoria(id) {
    const usos = usosDeCategoria(id);
    if (usos > 0) throw new Error(`No se puede eliminar: ${usos === 1 ? 'la usa 1 pendiente' : `la usan ${usos} pendientes`} (activos o completados).`);
    if (estado.categorias.length <= 1) throw new Error('Debe quedar al menos una categoría.');
    return db.ref('categorias/' + id).remove();
}

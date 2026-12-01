// Aportes de ahorro en tiempo real. En la Entrega 2 esto pasa a funcionar por proyecto.

import { db, TIMESTAMP } from './firebase.js';
import { INTEGRANTES } from './constantes.js';

export const estado = { cargado: false, aportes: [], meta: 6000000 };

let escuchas = [];

export function iniciar(alCambiar, alFallar) {
    detener();
    const refMeta = db.ref('configuracion/valor_meta');
    const refAportes = db.ref('ahorros');

    const metaCambio = (instantanea) => {
        const valor = instantanea.val();
        if (valor > 0) estado.meta = valor;
        alCambiar();
    };
    const aportesCambiaron = (instantanea) => {
        const crudo = instantanea.val() || {};
        estado.aportes = Object.keys(crudo)
            .map((id) => ({ id, ...crudo[id] }))
            .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
        estado.cargado = true;
        alCambiar();
    };

    refMeta.on('value', metaCambio, alFallar);
    refAportes.on('value', aportesCambiaron, alFallar);
    escuchas = [[refMeta, metaCambio], [refAportes, aportesCambiaron]];
}

export function detener() {
    escuchas.forEach(([ref, fn]) => ref.off('value', fn));
    escuchas = [];
    estado.cargado = false;
}

export function resumen() {
    const porPersona = Object.fromEntries(INTEGRANTES.map((n) => [n, 0]));
    let total = 0;
    for (const aporte of estado.aportes) {
        if (Object.hasOwn(porPersona, aporte.nombre)) {
            porPersona[aporte.nombre] += aporte.monto;
            total += aporte.monto;
        }
    }
    const metaGlobal = estado.meta * INTEGRANTES.length;
    const tope = (valor) => Math.min(valor, 100);
    return {
        total,
        metaGlobal,
        faltan: Math.max(metaGlobal - total, 0),
        porcentaje: tope((total / metaGlobal) * 100),
        personas: INTEGRANTES.map((nombre) => ({
            nombre,
            total: porPersona[nombre],
            porcentaje: tope((porPersona[nombre] / estado.meta) * 100),
        })),
    };
}

export const crearAporte = (nombre, monto) =>
    db.ref('ahorros').push().set({ nombre, monto, created_at: TIMESTAMP });

export const editarAporte = (id, monto) => db.ref('ahorros/' + id).update({ monto });

export const eliminarAporte = (id) => db.ref('ahorros/' + id).remove();

export const guardarMeta = (valor) => db.ref('configuracion/valor_meta').set(valor);

// Home: dos paneles que se deslizan (Ahorros y Pendientes) con listas minimalistas.

import { aportesSinProyecto, estado as estadoAhorros, hayQueMigrar, resumen } from '../ahorros.js';
import { activos, estado as estadoPendientes, proximos, vencimiento } from '../pendientes.js';
import { sesion } from '../sesion.js';
import { escapar, porcentaje } from '../ui.js';

const cargando = '<div class="ux-card"><div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div></div>';

const avisoMigracion = () => `
    <div class="ux-aviso ux-aviso-pendiente">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <div>
            <strong>Hay ${aportesSinProyecto().length} aportes de Brazil 2027 por actualizar</strong>
            <span>Hasta que se actualicen no se puede aportar. Descarga un respaldo y confirma, toma un minuto.</span>
            <div class="ux-mt-sm"><button class="ux-btn ux-btn-sm" data-accion="abrir-migracion"><i class="fa-solid fa-wand-magic-sparkles"></i>Actualizar datos</button></div>
        </div>
    </div>`;

// Cada ahorro es una fila: ícono, nombre y avance. Los archivados van al final, atenuados.
function filaProyecto(proyecto) {
    const r = resumen(proyecto);
    const apagada = proyecto.estado === 'archivado' ? ' ux-fila-apagada' : '';
    return `
        <a class="ux-fila-lista${apagada}" href="#/ahorros/${escapar(proyecto.id)}">
            <span class="ux-nav-card-icono"><i class="fa-solid ${escapar(proyecto.icono || 'fa-piggy-bank')}"></i></span>
            <span class="ux-fila-lista-titulo">${escapar(proyecto.nombre)}</span>
            <span class="ux-fila-lista-valor">${porcentaje(r.porcentaje)}</span>
        </a>`;
}

function panelAhorros() {
    const barra = `
        <div class="ux-panel-barra">
            <h2 class="ux-etiqueta ux-solo-ancho">Ahorros</h2>
            <button class="ux-btn ux-btn-sm" data-accion="abrir-proyecto"><i class="fa-solid fa-plus"></i>Nuevo proyecto</button>
        </div>`;
    if (!estadoAhorros.cargado) return barra + cargando;
    const activosLista = estadoAhorros.proyectos.filter((p) => p.estado !== 'archivado');
    const archivados = estadoAhorros.proyectos.filter((p) => p.estado === 'archivado');
    const cuerpo = estadoAhorros.proyectos.length === 0
        ? '<div class="ux-vacio"><i class="fa-solid fa-piggy-bank"></i>Aún no hay proyectos de ahorro.</div>'
        : `${activosLista.map(filaProyecto).join('')}
           ${archivados.length ? `<div class="ux-lista-seccion"><span class="ux-etiqueta">Archivados</span></div>${archivados.map(filaProyecto).join('')}` : ''}`;
    return `${hayQueMigrar() ? avisoMigracion() : ''}${barra}<div class="ux-card">${cuerpo}</div>`;
}

function filaProximo(pendiente) {
    const v = vencimiento(pendiente.fecha_limite);
    return `
        <a class="ux-fila-lista" href="#/pendientes">
            <span class="ux-fila-lista-titulo">${escapar(pendiente.descripcion)}</span>
            <span class="ux-fila-lista-valor ux-vence-${v.tipo}">${escapar(v.texto)}</span>
        </a>`;
}

function panelPendientes() {
    const barra = `
        <div class="ux-panel-barra">
            <h2 class="ux-etiqueta ux-solo-ancho">Pendientes</h2>
            <button class="ux-btn ux-btn-sm" data-accion="abrir-pendiente"><i class="fa-solid fa-plus"></i>Nuevo pendiente</button>
        </div>`;
    if (!estadoPendientes.cargado) return barra + cargando;
    const lista = activos();
    const vencidos = lista.filter((p) => vencimiento(p.fecha_limite).tipo === 'vencido').length;
    const resumenFila = `
        <a class="ux-fila-lista" href="#/pendientes">
            <span class="ux-nav-card-icono${vencidos ? ' alerta' : ''}"><i class="fa-solid fa-list-check"></i></span>
            <span class="ux-fila-lista-titulo">${vencidos ? `${lista.length} por hacer · ${vencidos} vencido${vencidos === 1 ? '' : 's'}` : `${lista.length} por hacer`}</span>
            <span class="ux-fila-lista-valor"><i class="fa-solid fa-chevron-right"></i></span>
        </a>`;
    const cuerpo = lista.length === 0
        ? '<div class="ux-vacio"><i class="fa-solid fa-clipboard-check"></i>No hay pendientes. ¡La familia está al día!</div>'
        : resumenFila + proximos(5).map(filaProximo).join('');
    return `${barra}<div class="ux-card">${cuerpo}</div>`;
}

export function vistaInicio(panel) {
    const enPendientes = panel === 'pendientes';
    return `
    <div class="ux-pagina"><div><h1>Hola, ${escapar(sesion.integrante)}</h1><p class="ux-solo-escritorio">Esto es lo que la familia tiene en marcha.</p></div></div>
    <div class="ux-subtabs ux-panel-tabs">
        <button class="ux-subtab${enPendientes ? '' : ' activo'}" data-accion="panel-home" data-panel="ahorros">Ahorros</button>
        <button class="ux-subtab${enPendientes ? ' activo' : ''}" data-accion="panel-home" data-panel="pendientes">Pendientes <span class="ux-contador">${estadoPendientes.cargado ? activos().length : '…'}</span></button>
    </div>
    <div class="ux-deslizable" id="home-deslizable">
        <section class="ux-panel" aria-label="Ahorros">${panelAhorros()}</section>
        <section class="ux-panel" aria-label="Pendientes">${panelPendientes()}</section>
    </div>`;
}

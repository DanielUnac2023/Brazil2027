// Home. En pantallas anchas (PC) son tarjetas; en celular y tableta, dos paneles deslizables con listas minimalistas.
// Se pintan las dos versiones y el CSS muestra la que corresponde (ux-home-pc / ux-home-movil).

import { aportesSinProyecto, estado as estadoAhorros, hayQueMigrar, resumen } from '../ahorros.js';
import { activos, completados, estado as estadoPendientes, proximos, vencimiento } from '../pendientes.js';
import { sesion } from '../sesion.js';
import { escapar, moneda, porcentaje } from '../ui.js';

const cargandoTarjeta = '<div class="ux-card"><div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div></div>';
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const avisoMigracion = () => `
    <div class="ux-aviso ux-aviso-pendiente">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <div>
            <strong>Hay ${aportesSinProyecto().length} aportes de Brazil 2027 por actualizar</strong>
            <span>Hasta que se actualicen no se puede aportar. Descarga un respaldo y confirma, toma un minuto.</span>
            <div class="ux-mt-sm"><button class="ux-btn ux-btn-sm" data-accion="abrir-migracion"><i class="fa-solid fa-wand-magic-sparkles"></i>Actualizar datos</button></div>
        </div>
    </div>`;

/* ---------- PC: tarjetas ---------- */

const textoModo = (p) => (p.modo === 'total_compartido' ? 'Total compartido' : 'Cada uno su meta');

function tarjetaProyecto(proyecto) {
    const r = resumen(proyecto);
    const archivado = proyecto.estado === 'archivado';
    return `
        <a class="ux-card ux-nav-card" href="#/ahorros/${escapar(proyecto.id)}">
            <div class="ux-nav-card-cab">
                <div class="ux-nav-card-icono"><i class="fa-solid ${escapar(proyecto.icono || 'fa-piggy-bank')}"></i></div>
                <div><h3>${escapar(proyecto.nombre)}</h3><small>${textoModo(proyecto)}${archivado ? ' · Archivado' : ''}</small></div>
            </div>
            <div class="ux-cifra-sm">${moneda(r.total)}</div>
            <div class="ux-progreso"><span data-ancho="${r.porcentaje}"></span></div>
            <div class="ux-nav-card-pie"><span>${porcentaje(r.porcentaje)} de ${moneda(r.metaGlobal)}</span><span>Faltan ${moneda(r.faltan)}</span></div>
        </a>`;
}

function seccionAhorrosPc() {
    if (!estadoAhorros.cargado) return cargandoTarjeta;
    const activosLista = estadoAhorros.proyectos.filter((p) => p.estado !== 'archivado');
    const archivados = estadoAhorros.proyectos.filter((p) => p.estado === 'archivado');
    const nuevo = `
        <button class="ux-card ux-nav-card ux-nav-card-nuevo" data-accion="abrir-proyecto">
            <div><i class="fa-solid fa-plus"></i><div>Nuevo proyecto de ahorro</div></div>
        </button>`;
    return `
    ${hayQueMigrar() ? avisoMigracion() : ''}
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">${activosLista.map(tarjetaProyecto).join('')}${nuevo}</div>
    ${archivados.length ? `
    <h2 class="ux-etiqueta ux-mt">Archivados</h2>
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">${archivados.map(tarjetaProyecto).join('')}</div>` : ''}`;
}

function seccionPendientesPc() {
    if (!estadoPendientes.cargado) return cargandoTarjeta;
    const lista = activos();
    const tipos = lista.map((p) => vencimiento(p.fecha_limite).tipo);
    const vencidos = tipos.filter((t) => t === 'vencido').length;
    const proximosN = tipos.filter((t) => t === 'pronto').length;
    return `
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">
        <a class="ux-card ux-nav-card" href="#/pendientes">
            <div class="ux-nav-card-cab">
                <div class="ux-nav-card-icono${vencidos ? ' alerta' : ''}"><i class="fa-solid fa-list-check"></i></div>
                <div><h3>Pendientes</h3><small>${plural(completados().length, 'completado', 'completados')} en el historial</small></div>
            </div>
            <div class="ux-cifra-sm">${lista.length} por hacer</div>
            <div class="ux-nav-card-pie"><span>${plural(vencidos, 'vencido', 'vencidos')}</span><span>${plural(proximosN, 'próximo', 'próximos')}</span></div>
        </a>
    </div>`;
}

function vistaInicioPc() {
    return `
    <div class="ux-pagina">
        <div><h1>Hola, ${escapar(sesion.integrante)}</h1><p>Esto es lo que la familia tiene en marcha.</p></div>
        <div class="ux-acciones">
            <button class="ux-btn ux-btn-borde" data-accion="abrir-pendiente"><i class="fa-solid fa-plus"></i>Nuevo pendiente</button>
            <button class="ux-btn" data-accion="abrir-proyecto"><i class="fa-solid fa-plus"></i>Nuevo proyecto</button>
        </div>
    </div>
    <h2 class="ux-etiqueta">Ahorros</h2>
    ${seccionAhorrosPc()}
    <h2 class="ux-etiqueta ux-mt">Pendientes</h2>
    ${seccionPendientesPc()}`;
}

/* ---------- Celular y tableta: paneles deslizables ---------- */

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
            <button class="ux-btn ux-btn-sm" data-accion="abrir-proyecto"><i class="fa-solid fa-plus"></i>Nuevo proyecto</button>
        </div>`;
    if (!estadoAhorros.cargado) return barra + cargandoTarjeta;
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
            <button class="ux-btn ux-btn-sm" data-accion="abrir-pendiente"><i class="fa-solid fa-plus"></i>Nuevo pendiente</button>
        </div>`;
    if (!estadoPendientes.cargado) return barra + cargandoTarjeta;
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

function vistaInicioMovil(panel) {
    const enPendientes = panel === 'pendientes';
    return `
    <div class="ux-pagina"><div><h1>Hola, ${escapar(sesion.integrante)}</h1></div></div>
    <div class="ux-subtabs">
        <button class="ux-subtab${enPendientes ? '' : ' activo'}" data-accion="panel-home" data-panel="ahorros">Ahorros</button>
        <button class="ux-subtab${enPendientes ? ' activo' : ''}" data-accion="panel-home" data-panel="pendientes">Pendientes <span class="ux-contador">${estadoPendientes.cargado ? activos().length : '…'}</span></button>
    </div>
    <div class="ux-deslizable" id="home-deslizable">
        <section class="ux-panel" aria-label="Ahorros">${panelAhorros()}</section>
        <section class="ux-panel" aria-label="Pendientes">${panelPendientes()}</section>
    </div>`;
}

export function vistaInicio(panel) {
    return `<div class="ux-home-movil">${vistaInicioMovil(panel)}</div><div class="ux-home-pc">${vistaInicioPc()}</div>`;
}

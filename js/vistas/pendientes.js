// Pantallas de pendientes activos, historial de completados, categorías y su modal de captura.

import { INTEGRANTES } from '../constantes.js';
import {
    PRIORIDADES, activosFiltrados, activos, completados, completadosOrdenados, estado, fechaCorta,
    filtros, nombreCategoria, usosDeCategoria, vencimiento,
} from '../pendientes.js';
import { sesion } from '../sesion.js';
import { cajaError, escapar, fechaHora } from '../ui.js';

const cargando = '<div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div>';
const prioridadDe = (valor) => PRIORIDADES.find((p) => p.valor === valor) ?? PRIORIDADES[1];
const esAutor = (p) => p.registrado_por === sesion.integrante;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const vistaGuardada = () => {
    try { return localStorage.getItem('familypro-vista') === 'tarjetas' ? 'tarjetas' : 'tabla'; } catch { return 'tabla'; }
};
export const guardarVista = (vista) => {
    try { localStorage.setItem('familypro-vista', vista); } catch { /* sin almacenamiento: solo no se recuerda */ }
};

/* ---------- Piezas ---------- */

const etiquetaPrioridad = (valor) => `<span class="ux-estado ux-estado-${prioridadDe(valor).color}">${prioridadDe(valor).nombre}</span>`;
const etiquetaCategoria = (id) => `<span class="ux-estado ux-estado-gris">${escapar(nombreCategoria(id))}</span>`;

function textoVence(p) {
    const v = vencimiento(p.fecha_limite);
    if (v.tipo === 'sin') return '<span class="ux-secundario">Sin fecha</span>';
    return `<span class="ux-vence-${v.tipo}">${escapar(v.texto)}</span>`;
}

const botonEliminar = (p) => (esAutor(p)
    ? `<button class="ux-btn ux-btn-peligro-borde ux-btn-sm ux-btn-icono ux-solo-escritorio" title="Eliminar" data-accion="eliminar-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-trash"></i></button>`
    : '');

// Tocar la fila abre el pendiente para editarlo; en celular es la única forma, junto con Completar.
const filaPendiente = (p) => `
    <tr data-accion="abrir-pendiente" data-id="${escapar(p.id)}">
        <td class="ux-titulo" data-label="Pendiente"><span class="ux-fuerte">${escapar(p.descripcion)}</span><span class="ux-secundario">${escapar(p.justificacion)}</span></td>
        <td data-label="Categoría">${etiquetaCategoria(p.categoria_id)}</td>
        <td data-label="Prioridad">${etiquetaPrioridad(p.prioridad)}</td>
        <td data-label="Responsable">${escapar(p.responsable)}</td>
        <td data-label="Vence">${textoVence(p)}</td>
        <td class="ux-acciones-celda">
            <button class="ux-btn ux-btn-sm" title="Completar" data-accion="completar-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-check"></i><span class="ux-solo-escritorio">Completar</span></button>
            <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono ux-solo-escritorio" title="Editar" data-accion="abrir-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-pen"></i></button>
            ${botonEliminar(p)}
        </td>
    </tr>`;

function tarjetaPendiente(p) {
    const v = vencimiento(p.fecha_limite);
    const clase = v.tipo === 'vencido' ? ' ux-vencido' : v.tipo === 'pronto' ? ' ux-pronto' : '';
    const fecha = v.tipo === 'sin' ? '' : ` · <span class="ux-vence-${v.tipo}">${escapar(v.tipo === 'vencido' ? 'vencido ' + fechaCorta(p.fecha_limite) : v.texto)}</span>`;
    return `
    <div class="ux-card ux-pendiente-card${clase}">
        <h3>${escapar(p.descripcion)}</h3><p>${escapar(p.justificacion)}</p>
        <div class="ux-pendiente-meta">${etiquetaCategoria(p.categoria_id)}${etiquetaPrioridad(p.prioridad)}</div>
        <div class="ux-pendiente-pie"><span>${escapar(p.responsable)}${fecha}</span>
            <span class="ux-fila">
                <button class="ux-btn ux-btn-sm" title="Completar" data-accion="completar-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-check"></i></button>
                <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" title="Editar" data-accion="abrir-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-pen"></i></button>
                ${botonEliminar(p)}
            </span></div>
    </div>`;
}

const opciones = (lista, seleccionado) => lista
    .map(([valor, nombre]) => `<option value="${escapar(valor)}"${valor === seleccionado ? ' selected' : ''}>${escapar(nombre)}</option>`).join('');

export const opcionesCategoria = (seleccionada = '', conTodas = false) =>
    opciones([...(conTodas ? [['', 'Todas']] : []), ...estado.categorias.map((c) => [c.id, c.nombre])], seleccionada);

export const opcionesResponsable = (seleccionado, conTodos = false) =>
    opciones([...(conTodos ? [['', 'Todos']] : []), ...INTEGRANTES.map((n) => [n, n])], seleccionado);

/* ---------- Resultados (se repintan solos al filtrar o llegar datos) ---------- */

function chipsHtml() {
    const chips = [];
    if (filtros.texto) chips.push(['texto', `Texto: ${filtros.texto}`]);
    if (filtros.categoria) chips.push(['categoria', `Categoría: ${nombreCategoria(filtros.categoria)}`]);
    if (filtros.prioridad) chips.push(['prioridad', `Prioridad: ${prioridadDe(filtros.prioridad).nombre}`]);
    if (filtros.responsable) chips.push(['responsable', `Responsable: ${filtros.responsable}`]);
    return chips.map(([clave, texto]) =>
        `<span class="ux-chip">${escapar(texto)} <button type="button" data-accion="quitar-filtro" data-filtro="${clave}" aria-label="Quitar"><i class="fa-solid fa-xmark"></i></button></span>`).join('');
}

// En celular siempre es una lista compacta, así que la vista de tarjetas solo existe en pantallas anchas.
export const esMovil = () => window.matchMedia('(max-width: 767px)').matches;

export function resultadosHtml(vistaElegida) {
    const vista = esMovil() ? 'tabla' : vistaElegida;
    const lista = activosFiltrados();
    if (lista.length === 0) {
        const mensaje = activos().length === 0
            ? 'No hay pendientes. ¡La familia está al día!'
            : 'Ningún pendiente coincide con los filtros.';
        return `<div class="ux-card"><div class="ux-vacio"><i class="fa-solid fa-clipboard-check"></i>${mensaje}</div></div>`;
    }
    const pie = `Mostrando ${lista.length} de ${plural(activos().length, 'pendiente', 'pendientes')}`;
    if (vista === 'tarjetas') {
        return `<div class="ux-rejilla ux-rejilla-3">${lista.map(tarjetaPendiente).join('')}</div><div class="ux-card-pie">${pie}</div>`;
    }
    return `
    <div class="ux-card ux-tabla-envoltura">
        <table class="ux-tabla">
            <thead><tr><th>Pendiente</th><th>Categoría</th><th>Prioridad</th><th>Responsable</th><th>Vence</th><th></th></tr></thead>
            <tbody>${lista.map(filaPendiente).join('')}</tbody>
        </table>
        <div class="ux-card-pie">${pie}</div>
    </div>`;
}

const subtabs = (activa) => `
    <div class="ux-subtabs">
        <a class="ux-subtab${activa === 'activos' ? ' activo' : ''}" href="#/pendientes">Activos <span class="ux-contador" data-contador="activos">${activos().length}</span></a>
        <a class="ux-subtab${activa === 'completados' ? ' activo' : ''}" href="#/pendientes/historial">Completados <span class="ux-contador" data-contador="completados">${completados().length}</span></a>
    </div>`;

export function vistaPendientes(vista, filtrosAbiertos = false) {
    if (!estado.cargado) return cargando;
    const extras = [filtros.categoria, filtros.prioridad, filtros.responsable].filter(Boolean).length;
    return `
    <div class="ux-pagina">
        <div><h1>Pendientes</h1><p class="ux-solo-escritorio">Lo que la familia tiene por hacer.</p></div>
        <div class="ux-acciones">
            <div class="ux-vista ux-solo-escritorio">
                <button data-accion="vista" data-vista="tabla" class="${vista === 'tabla' ? 'activo' : ''}" title="Ver como tabla"><i class="fa-solid fa-table-list"></i></button>
                <button data-accion="vista" data-vista="tarjetas" class="${vista === 'tarjetas' ? 'activo' : ''}" title="Ver como tarjetas"><i class="fa-solid fa-table-cells-large"></i></button>
            </div>
            <button class="ux-btn ux-btn-borde" data-accion="abrir-categorias" title="Categorías"><i class="fa-solid fa-tags"></i><span class="ux-solo-escritorio">Categorías</span></button>
            <button class="ux-btn" data-accion="abrir-pendiente"><i class="fa-solid fa-plus"></i><span class="ux-solo-escritorio">Nuevo pendiente</span><span class="ux-solo-movil">Nuevo</span></button>
        </div>
    </div>
    ${subtabs('activos')}
    <div class="ux-card ux-filtros${filtrosAbiertos ? ' abierto' : ''}">
        <div class="ux-filtros-fila">
            <div class="ux-campo ux-buscar"><label for="f-buscar">Buscar</label>
                <input class="ux-input" id="f-buscar" data-filtro="texto" placeholder="Descripción o justificación" value="${escapar(filtros.texto)}"></div>
            <button type="button" class="ux-btn ux-btn-borde ux-solo-movil" data-accion="alternar-filtros"><i class="fa-solid fa-sliders"></i>Filtros y orden${extras ? ` (${extras})` : ''}</button>
            <div class="ux-campo ux-filtro-extra"><label for="f-cat">Categoría</label>
                <select class="ux-select" id="f-cat" data-filtro="categoria">${opcionesCategoria(filtros.categoria, true)}</select></div>
            <div class="ux-campo ux-filtro-extra"><label for="f-pri">Prioridad</label>
                <select class="ux-select" id="f-pri" data-filtro="prioridad">${opciones([['', 'Todas'], ...PRIORIDADES.map((p) => [p.valor, p.nombre])], filtros.prioridad)}</select></div>
            <div class="ux-campo ux-filtro-extra"><label for="f-resp">Responsable</label>
                <select class="ux-select" id="f-resp" data-filtro="responsable">${opcionesResponsable(filtros.responsable, true)}</select></div>
            <div class="ux-campo ux-filtro-extra"><label for="f-orden">Ordenar por</label>
                <select class="ux-select" id="f-orden" data-filtro="orden">${opciones([['vencimiento', 'Fecha de vencimiento'], ['categoria', 'Categoría'], ['prioridad', 'Prioridad'], ['recientes', 'Más recientes']], filtros.orden)}</select></div>
            <button class="ux-btn ux-btn-borde ux-filtro-extra" data-accion="restablecer-filtros"><i class="fa-solid fa-rotate-left"></i>Restablecer</button>
        </div>
        <div class="ux-filtros-aplicados" id="pend-chips">${chipsHtml()}</div>
    </div>
    <div id="pend-resultados">${resultadosHtml(vista)}</div>`;
}

// Actualiza solo lo que cambia con los datos en vivo, para no quitar el foco del buscador. Devuelve false si hay que pintar todo.
export function actualizarPendientes(vista) {
    const resultados = document.getElementById('pend-resultados');
    if (!resultados || !estado.cargado) return false;
    resultados.innerHTML = resultadosHtml(vista);
    document.getElementById('pend-chips').innerHTML = chipsHtml();
    document.querySelectorAll('[data-contador]').forEach((el) => {
        el.textContent = el.dataset.contador === 'activos' ? activos().length : completados().length;
    });
    const selector = document.getElementById('f-cat');
    const nuevasOpciones = opcionesCategoria(filtros.categoria, true);
    if (selector && selector.innerHTML !== nuevasOpciones) selector.innerHTML = nuevasOpciones;
    const extras = [filtros.categoria, filtros.prioridad, filtros.responsable].filter(Boolean).length;
    const boton = document.querySelector('[data-accion="alternar-filtros"]');
    if (boton) boton.innerHTML = `<i class="fa-solid fa-sliders"></i>Filtros y orden${extras ? ` (${extras})` : ''}`;
    return true;
}

/* ---------- Historial ---------- */

export function vistaHistorial() {
    if (!estado.cargado) return cargando;
    const lista = completadosOrdenados();
    const cuerpo = lista.length === 0
        ? '<div class="ux-vacio"><i class="fa-solid fa-clock-rotate-left"></i>Aún no se ha completado ningún pendiente.</div>'
        : `<table class="ux-tabla">
            <thead><tr><th>Pendiente</th><th>Categoría</th><th>Completado por</th><th>Fecha</th><th></th></tr></thead>
            <tbody>${lista.map((p) => `
                <tr class="ux-fila-hecha">
                    <td class="ux-titulo" data-label="Pendiente"><span class="ux-fuerte">${escapar(p.descripcion)}</span><span class="ux-secundario">${escapar(p.justificacion)}</span></td>
                    <td data-label="Categoría">${etiquetaCategoria(p.categoria_id)}</td>
                    <td data-label="Completado por">${escapar(p.completado_por)}</td>
                    <td data-label="Fecha"><span class="ux-estado ux-estado-verde"><i class="fa-solid fa-check"></i>${escapar(fechaHora(p.completado_at))}</span></td>
                    <td class="ux-acciones-celda"><button class="ux-btn ux-btn-borde ux-btn-sm" title="Reabrir" data-accion="reabrir-pendiente" data-id="${escapar(p.id)}"><i class="fa-solid fa-rotate-left"></i><span class="ux-solo-escritorio">Reabrir</span></button></td>
                </tr>`).join('')}</tbody>
        </table>
        <div class="ux-card-pie">Mostrando ${plural(lista.length, 'completado', 'completados')}</div>`;
    return `
    <div class="ux-pagina"><div><h1>Pendientes</h1><p>Historial de lo que ya se resolvió.</p></div></div>
    ${subtabs('completados')}
    <div class="ux-card ux-tabla-envoltura">${cuerpo}</div>`;
}

/* ---------- Modales ---------- */

const cabecera = (titulo, idTitulo = '') => `
    <div class="ux-modal-cab"><h2${idTitulo ? ` id="${idTitulo}"` : ''}>${titulo}</h2>
        <button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>`;

export function categoriasHtml() {
    if (estado.categorias.length === 0) return '<div class="ux-vacio"><i class="fa-solid fa-tags"></i>Aún no hay categorías.</div>';
    return `<div class="ux-lista">${estado.categorias.map((c) => {
        const usos = usosDeCategoria(c.id);
        return `
        <div class="ux-lista-item">
            <div><span class="ux-fuerte">${escapar(c.nombre)}</span><span class="ux-secundario">${plural(usos, 'pendiente', 'pendientes')}</span></div>
            <div class="ux-lista-der">
                <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-accion="editar-categoria" data-id="${escapar(c.id)}" title="Renombrar"><i class="fa-solid fa-pen"></i></button>
                <button class="ux-btn ux-btn-peligro-borde ux-btn-sm ux-btn-icono" data-accion="eliminar-categoria" data-id="${escapar(c.id)}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>`;
    }).join('')}</div>`;
}

export function modalesPendientes() {
    return `
    <dialog class="ux-modal" id="m-pendiente">
        <form data-enviar="pendiente" novalidate>
            ${cabecera('Nuevo pendiente', 'm-pendiente-titulo')}
            <div class="ux-modal-cuerpo"><div class="ux-form ux-form-2">
                <div class="ux-completo">${cajaError()}</div>
                <input type="hidden" name="id">
                <div class="ux-campo ux-completo"><label for="n-desc">Descripción</label>
                    <input class="ux-input" id="n-desc" name="descripcion" maxlength="200" placeholder="Ej: Pintar el carro" required></div>
                <div class="ux-campo"><label for="n-cat">Categoría</label><select class="ux-select" id="n-cat" name="categoria_id" required></select></div>
                <div class="ux-campo"><label for="n-resp">Responsable</label><select class="ux-select" id="n-resp" name="responsable" required></select></div>
                <div class="ux-campo"><label>Prioridad</label>
                    <div class="ux-opciones">${PRIORIDADES.map((p) => `<label><input type="radio" name="prioridad" value="${p.valor}"${p.valor === 'media' ? ' checked' : ''}><span>${p.nombre}</span></label>`).join('')}</div></div>
                <div class="ux-campo"><label for="n-fecha">Fecha límite <span class="ux-opcional">(opcional)</span></label>
                    <input class="ux-input" id="n-fecha" name="fecha_limite" type="date"></div>
                <div class="ux-campo ux-completo"><label for="n-just">Justificación</label>
                    <textarea class="ux-textarea" id="n-just" name="justificacion" maxlength="1000" placeholder="¿Por qué hay que hacerlo?" required></textarea></div>
            </div></div>
            <div class="ux-modal-pie">
                <button type="button" class="ux-btn ux-btn-peligro-borde ux-pie-izq" id="m-pendiente-eliminar" data-accion="eliminar-pendiente" hidden><i class="fa-solid fa-trash"></i>Eliminar</button>
                <button type="button" class="ux-btn ux-btn-borde" data-cerrar>Cancelar</button>
                <button class="ux-btn" type="submit"><i class="fa-solid fa-floppy-disk"></i>Guardar</button></div>
        </form>
    </dialog>

    <dialog class="ux-modal ux-modal-chico" id="m-categorias"><div class="ux-modal-flex">
        ${cabecera('Categorías')}
        <div class="ux-modal-cuerpo">
            <form data-enviar="categoria" novalidate class="ux-form">
                ${cajaError()}
                <input type="hidden" name="id">
                <div class="ux-campo"><label for="c-nombre" id="c-etiqueta">Nueva categoría</label>
                    <div class="ux-fila"><input class="ux-input" id="c-nombre" name="nombre" maxlength="40" placeholder="Ej: Estudio" required>
                        <button class="ux-btn" type="submit" id="c-guardar"><i class="fa-solid fa-plus"></i>Agregar</button></div></div>
                <div class="ux-fila" id="c-cancelar-fila" hidden><button type="button" class="ux-btn ux-btn-borde ux-btn-sm" data-accion="cancelar-categoria">Cancelar edición</button></div>
            </form>
            <div class="ux-mt" id="categorias-lista"></div>
        </div>
    </div></dialog>`;
}

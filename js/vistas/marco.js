// Marco de la app con sesión: barra superior (celular), menú lateral, contenido y modales fijos.

import { NOMBRE_APP } from '../constantes.js';
import { estado } from '../ahorros.js';
import { escapar } from '../ui.js';
import { sesion } from '../sesion.js';
import { modalesAhorro } from './ahorro.js';
import { modalesPendientes } from './pendientes.js';

export function marcoApp() {
    return `
    <header class="ux-topbar">
        <button class="ux-btn ux-btn-borde ux-btn-icono" data-accion="menu" aria-label="Abrir menú"><i class="fa-solid fa-bars"></i></button>
        <span class="ux-marca"><i class="fa-solid fa-people-roof"></i>${NOMBRE_APP}</span>
    </header>
    <div class="ux-velo" id="velo" data-accion="menu-cerrar"></div>
    <aside class="ux-sidebar" id="menu">
        <div class="ux-marca"><i class="fa-solid fa-people-roof"></i>${NOMBRE_APP}</div>
        <nav class="ux-menu" id="menu-nav"></nav>
        <div class="ux-usuario">
            <div class="ux-avatar">${escapar(sesion.integrante?.[0] ?? '?')}</div>
            <div class="ux-usuario-datos"><strong>${escapar(sesion.integrante)}</strong><span>${escapar(sesion.usuario?.email)}</span></div>
            <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-accion="salir" title="Cerrar sesión"><i class="fa-solid fa-right-from-bracket"></i></button>
        </div>
    </aside>
    <main class="ux-main" id="contenido"></main>
    <div id="modales">${modalesAhorro()}${modalesPendientes()}</div>`;
}

export function menuHtml(ruta) {
    const item = (activo, href, icono, texto) =>
        `<a class="ux-menu-item ${activo ? 'activo' : ''}" href="${href}"><i class="fa-solid ${icono}"></i>${escapar(texto)}</a>`;
    const activos = estado.proyectos.filter((p) => p.estado !== 'archivado');
    return `
        ${item(ruta.nombre === 'inicio', '#/inicio', 'fa-house', 'Inicio')}
        ${item(ruta.nombre === 'pendientes' || ruta.nombre === 'historial', '#/pendientes', 'fa-list-check', 'Pendientes')}
        ${activos.length ? '<div class="ux-menu-titulo">Ahorros</div>' : ''}
        ${activos.map((p) => item(ruta.nombre === 'ahorro' && ruta.id === p.id, `#/ahorros/${encodeURIComponent(p.id)}`, p.icono || 'fa-piggy-bank', p.nombre)).join('')}`;
}

export function alternarMenu(abrir) {
    document.getElementById('menu')?.classList.toggle('abierto', abrir);
    document.getElementById('velo')?.classList.toggle('visible', abrir);
}

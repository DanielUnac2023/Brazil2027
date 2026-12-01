// Pantallas sin sesión: iniciar sesión, crear cuenta y "un último paso".

import { INTEGRANTES, NOMBRE_APP } from '../constantes.js';
import { cajaError, escapar } from '../ui.js';
import { sesion } from '../sesion.js';

const marca = `
    <div class="ux-acceso-marca">
        <h1><i class="fa-solid fa-people-roof"></i> ${NOMBRE_APP}</h1>
        <p>Ahorros y pendientes de la familia</p>
    </div>`;

const pestanas = (activa) => `
    <div class="ux-subtabs">
        <a class="ux-subtab ${activa === 'login' ? 'activo' : ''}" href="#/login">Iniciar sesión</a>
        <a class="ux-subtab ${activa === 'registro' ? 'activo' : ''}" href="#/registro">Crear cuenta</a>
    </div>`;

const opcionesIntegrante = (tomados = []) => `
    <option value="" disabled selected>Selecciona tu nombre</option>
    ${INTEGRANTES.map((n) => tomados.includes(n)
        ? `<option value="${n}" disabled>${n} (ya registrado)</option>`
        : `<option value="${n}">${n}</option>`).join('')}`;

export function vistaLogin() {
    return `
    <main class="ux-acceso"><div class="ux-card ux-acceso-card">
        ${marca}
        ${pestanas('login')}
        <form class="ux-form" data-enviar="login" novalidate>
            ${cajaError()}
            <div class="ux-campo">
                <label for="correo">Correo</label>
                <input class="ux-input" id="correo" name="correo" type="email" autocomplete="email" placeholder="tu@correo.com" required>
            </div>
            <div class="ux-campo">
                <label for="clave">Contraseña</label>
                <input class="ux-input" id="clave" name="clave" type="password" autocomplete="current-password" required>
            </div>
            <button class="ux-btn ux-btn-bloque" type="submit"><i class="fa-solid fa-right-to-bracket"></i>Entrar</button>
        </form>
        <div class="ux-acceso-enlaces"><a href="#/login" data-accion="olvide">Olvidé mi contraseña</a></div>
    </div></main>`;
}

export function vistaRegistro() {
    return `
    <main class="ux-acceso"><div class="ux-card ux-acceso-card">
        ${marca}
        ${pestanas('registro')}
        <form class="ux-form" data-enviar="registro" novalidate>
            ${cajaError()}
            <div class="ux-campo">
                <label for="correo">Correo</label>
                <input class="ux-input" id="correo" name="correo" type="email" autocomplete="email" placeholder="tu@correo.com" required>
            </div>
            <div class="ux-campo">
                <label for="clave">Contraseña</label>
                <input class="ux-input" id="clave" name="clave" type="password" autocomplete="new-password" minlength="6" required>
                <span class="ux-ayuda">Mínimo 6 caracteres.</span>
            </div>
            <hr class="ux-separador">
            <div class="ux-campo">
                <label for="integrante">¿Qué integrante eres?</label>
                <select class="ux-select" id="integrante" name="integrante" required>${opcionesIntegrante()}</select>
            </div>
            <div class="ux-campo">
                <label for="codigo">Código de familia</label>
                <input class="ux-input" id="codigo" name="codigo" type="password" autocomplete="off" required>
                <span class="ux-ayuda">Te lo da quien administra la app.</span>
            </div>
            <button class="ux-btn ux-btn-bloque" type="submit"><i class="fa-solid fa-user-plus"></i>Crear cuenta</button>
        </form>
    </div></main>`;
}

// Para quien tiene cuenta pero todavía no eligió integrante (o el código falló al registrarse).
export function vistaPerfil() {
    const aviso = sesion.errorPerfil
        ? `<div class="ux-aviso ux-aviso-error"><i class="fa-solid fa-circle-exclamation"></i><div><span>${escapar(sesion.errorPerfil)}</span></div></div>`
        : '';
    return `
    <main class="ux-acceso"><div class="ux-card ux-acceso-card">
        ${marca}
        <h2 class="ux-centro">Un último paso</h2>
        <p class="ux-centro ux-secundario">Cuenta: ${escapar(sesion.usuario?.email)}</p>
        <form class="ux-form" data-enviar="perfil" novalidate>
            ${aviso}
            ${cajaError()}
            <div class="ux-campo">
                <label for="integrante">¿Qué integrante eres?</label>
                <select class="ux-select" id="integrante" name="integrante" required>${opcionesIntegrante(sesion.tomados)}</select>
            </div>
            <div class="ux-campo">
                <label for="codigo">Código de familia</label>
                <input class="ux-input" id="codigo" name="codigo" type="password" autocomplete="off" required>
            </div>
            <button class="ux-btn ux-btn-bloque" type="submit"><i class="fa-solid fa-check"></i>Continuar</button>
        </form>
        <div class="ux-acceso-enlaces"><a href="#/login" data-accion="salir">Cerrar sesión</a></div>
    </div></main>`;
}

export const cargandoHtml = '<div class="ux-acceso"><div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div></div>';

// Piezas de interfaz compartidas: avisos, modales, confirmación, formato y despacho de eventos.

export function escapar(texto) {
    const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(texto ?? '').replace(/[&<>"']/g, (c) => mapa[c]);
}

export function moneda(numero) {
    return '$' + Number(numero || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 });
}

export function porcentaje(valor) {
    return valor.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + ' %';
}

export function fechaHora(marca) {
    if (!marca) return '';
    return new Date(marca).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/* ---------- Avisos ---------- */

export function aviso(mensaje, tipo = 'exito') {
    const contenedor = document.getElementById('toasts');
    if (!contenedor) return;
    const el = document.createElement('div');
    el.className = 'ux-toast' + (tipo === 'error' ? ' ux-toast-error' : '');
    el.textContent = mensaje;
    contenedor.appendChild(el);
    setTimeout(() => el.remove(), tipo === 'error' ? 6000 : 3500);
}

/* ---------- Modales ---------- */

export function abrirModal(id) {
    document.getElementById(id)?.showModal();
}

export function cerrarModal(id) {
    document.getElementById(id)?.close();
}

// Pregunta antes de una acción destructiva. Devuelve una promesa con true o false.
export function confirmar({ titulo, detalle = 'Esta acción no se puede deshacer.', icono = 'fa-trash', aceptar = 'Eliminar', peligro = true, exito = false }) {
    return new Promise((resolver) => {
        const dialogo = document.createElement('dialog');
        dialogo.className = 'ux-modal ux-modal-chico';
        dialogo.innerHTML = `
            <div class="ux-modal-flex">
                <div class="ux-confirm">
                    <div class="ux-confirm-icono ${peligro ? '' : exito ? 'ux-confirm-ok' : 'ux-confirm-info'}"><i class="fa-solid ${escapar(icono)}"></i></div>
                    <h2>${escapar(titulo)}</h2>
                    <p>${escapar(detalle)}</p>
                </div>
                <div class="ux-modal-pie ux-centrado">
                    <button type="button" class="ux-btn ux-btn-borde" data-resultado="no">Cancelar</button>
                    <button type="button" class="ux-btn ${peligro ? 'ux-btn-peligro' : ''}" data-resultado="si">${escapar(aceptar)}</button>
                </div>
            </div>`;
        let respuesta = false;
        dialogo.addEventListener('click', (e) => {
            if (e.target.closest('[data-resultado="si"]')) { respuesta = true; dialogo.close(); }
            else if (e.target.closest('[data-resultado="no"]') || e.target === dialogo) dialogo.close();
        });
        dialogo.addEventListener('close', () => { dialogo.remove(); resolver(respuesta); });
        document.body.appendChild(dialogo);
        dialogo.showModal();
    });
}

/* ---------- Despacho de eventos (sin onclick en el HTML) ---------- */

const acciones = new Map();
const envios = new Map();

export const alHacerClic = (nombre, fn) => acciones.set(nombre, fn);
export const alEnviar = (nombre, fn) => envios.set(nombre, fn);

export function iniciarEventos() {
    document.addEventListener('click', (e) => {
        const cerrar = e.target.closest('[data-cerrar]');
        if (cerrar) { cerrar.closest('dialog')?.close(); return; }
        if (e.target instanceof HTMLDialogElement && e.target.classList.contains('ux-modal')) { e.target.close(); return; }

        const disparador = e.target.closest('[data-accion]');
        if (disparador) {
            const fn = acciones.get(disparador.dataset.accion);
            if (fn) { e.preventDefault(); fn(disparador, e); }
        }
    });

    document.addEventListener('submit', (e) => {
        const nombre = e.target.dataset?.enviar;
        const fn = nombre && envios.get(nombre);
        if (fn) { e.preventDefault(); fn(e.target, e); }
    });
}

/* ---------- Formularios ---------- */

export function mostrarError(formulario, mensaje) {
    const caja = formulario.querySelector('[data-error]');
    if (!caja) return;
    caja.querySelector('span').textContent = mensaje || '';
    caja.hidden = !mensaje;
}

// Ejecuta una operación con el botón bloqueado y muestra el error dentro del formulario.
export async function ejecutar(formulario, operacion, convertirError = (e) => e.message) {
    const boton = formulario.querySelector('[type="submit"]');
    mostrarError(formulario, '');
    if (boton) boton.disabled = true;
    try {
        return await operacion();
    } catch (error) {
        mostrarError(formulario, convertirError(error));
    } finally {
        if (boton) boton.disabled = false;
    }
}

export function cajaError() {
    return '<div class="ux-aviso ux-aviso-error" data-error hidden><i class="fa-solid fa-circle-exclamation"></i><div><span></span></div></div>';
}

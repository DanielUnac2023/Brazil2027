// Pantalla de un proyecto de ahorro, su historial y sus modales.

import { PROYECTO_ACTUAL } from '../constantes.js';
import { estado, resumen } from '../ahorros.js';
import { sesion } from '../sesion.js';
import { cajaError, escapar, fechaHora, moneda, porcentaje } from '../ui.js';

const tarjetaPersona = (persona, meta) => `
    <div class="ux-card ux-integrante">
        <div class="ux-integrante-cab">
            <span class="ux-integrante-nombre"><span class="ux-avatar">${escapar(persona.nombre[0])}</span>${escapar(persona.nombre)}</span>
            ${persona.nombre === sesion.integrante ? '<span class="ux-estado ux-estado-azul">Tú</span>' : ''}
        </div>
        <div class="ux-cifra-sm">${moneda(persona.total)}</div>
        <div class="ux-progreso ux-mt-sm"><span data-ancho="${persona.porcentaje}"></span></div>
        <div class="ux-progreso-meta"><span>${porcentaje(persona.porcentaje)}</span><span>de ${moneda(meta)}</span></div>
    </div>`;

export function vistaAhorro() {
    if (!estado.cargado) return '<div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div>';
    const r = resumen();
    return `
    <div class="ux-pagina">
        <div>
            <h1>${escapar(PROYECTO_ACTUAL.nombre)} ✈️</h1>
            <p>Cada uno ahorra su meta de ${moneda(estado.meta)}.</p>
        </div>
        <div class="ux-acciones">
            <button class="ux-btn ux-btn-borde" data-accion="abrir-historial"><i class="fa-solid fa-clock-rotate-left"></i>Historial</button>
            <button class="ux-btn" data-accion="abrir-aporte"><i class="fa-solid fa-plus"></i>Aportar</button>
        </div>
    </div>

    <div class="ux-card"><div class="ux-card-cuerpo ux-centro">
        <div class="ux-etiqueta">Meta global colectiva</div>
        <div class="ux-cifra">${moneda(r.total)}</div>
        <div class="ux-progreso ux-mt-sm"><span data-ancho="${r.porcentaje}"></span></div>
        <div class="ux-progreso-meta"><span>${porcentaje(r.porcentaje)} de ${moneda(r.metaGlobal)}</span><span>Faltan ${moneda(r.faltan)}</span></div>
    </div></div>

    <h2 class="ux-etiqueta ux-mt">Por integrante</h2>
    <div class="ux-rejilla ux-rejilla-4 ux-mt-sm">${r.personas.map((p) => tarjetaPersona(p, estado.meta)).join('')}</div>

    <div class="ux-fila ux-mt ux-fin">
        <button class="ux-btn ux-btn-borde ux-btn-sm" data-accion="abrir-meta"><i class="fa-solid fa-pen"></i>Editar meta</button>
    </div>`;
}

export function vistaInicio() {
    const saludo = `
    <div class="ux-pagina"><div><h1>Hola, ${escapar(sesion.integrante)}</h1><p>Esto es lo que la familia tiene en marcha.</p></div></div>
    <h2 class="ux-etiqueta">Ahorros</h2>`;
    if (!estado.cargado) return saludo + '<div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div>';
    const r = resumen();
    return `${saludo}
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">
        <a class="ux-card ux-nav-card" href="#/ahorros/${escapar(PROYECTO_ACTUAL.id)}">
            <div class="ux-nav-card-cab">
                <div class="ux-nav-card-icono"><i class="fa-solid ${escapar(PROYECTO_ACTUAL.icono)}"></i></div>
                <div><h3>${escapar(PROYECTO_ACTUAL.nombre)}</h3><small>Cada uno su meta</small></div>
            </div>
            <div class="ux-cifra-sm">${moneda(r.total)}</div>
            <div class="ux-progreso"><span data-ancho="${r.porcentaje}"></span></div>
            <div class="ux-nav-card-pie"><span>${porcentaje(r.porcentaje)} de ${moneda(r.metaGlobal)}</span><span>${r.personas.length} integrantes</span></div>
        </a>
    </div>`;
}

// Lista del modal de historial: solo los aportes propios se editan o eliminan.
export function historialHtml() {
    if (estado.aportes.length === 0) return '<div class="ux-vacio"><i class="fa-solid fa-piggy-bank"></i>Aún no hay aportes.</div>';
    return `<div class="ux-lista">${estado.aportes.map((a) => {
        const propio = a.nombre === sesion.integrante;
        const id = escapar(a.id);
        const acciones = propio ? `
            <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-accion="abrir-aporte" data-id="${id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
            <button class="ux-btn ux-btn-peligro-borde ux-btn-sm ux-btn-icono" data-accion="eliminar-aporte" data-id="${id}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : '';
        return `
        <div class="ux-lista-item">
            <div><span class="ux-fuerte">${escapar(a.nombre)}</span><span class="ux-secundario">${escapar(fechaHora(a.created_at))}</span></div>
            <div class="ux-lista-der"><span class="ux-monto">+${moneda(a.monto)}</span>${acciones}</div>
        </div>`;
    }).join('')}</div>`;
}

const cabecera = (titulo) => `
    <div class="ux-modal-cab"><h2>${titulo}</h2>
        <button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>`;

// Modales fijos: se crean una vez y solo cambian sus campos, para no cerrarse con cada cambio en vivo.
export function modalesAhorro() {
    return `
    <dialog class="ux-modal ux-modal-chico" id="m-aporte">
        <form data-enviar="aporte" novalidate>
            <div class="ux-modal-cab"><h2 id="m-aporte-titulo">Registrar aporte</h2>
                <button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>
            <div class="ux-modal-cuerpo"><div class="ux-form">
                ${cajaError()}
                <input type="hidden" name="id">
                <div class="ux-aviso"><i class="fa-solid fa-circle-info"></i><div><strong>Aportas como ${escapar(sesion.integrante)}</strong><span>Proyecto: ${escapar(PROYECTO_ACTUAL.nombre)}</span></div></div>
                <div class="ux-campo"><label for="a-monto">Monto ($)</label>
                    <input class="ux-input" id="a-monto" name="monto" type="number" inputmode="decimal" min="1" step="any" placeholder="Ej: 150000" required></div>
            </div></div>
            <div class="ux-modal-pie"><button type="button" class="ux-btn ux-btn-borde" data-cerrar>Cancelar</button>
                <button class="ux-btn" type="submit"><i class="fa-solid fa-floppy-disk"></i>Guardar</button></div>
        </form>
    </dialog>

    <dialog class="ux-modal ux-modal-ancho" id="m-historial"><div class="ux-modal-flex">
        ${cabecera('Historial de aportes')}
        <div class="ux-modal-cuerpo" id="historial-lista"></div>
    </div></dialog>

    <dialog class="ux-modal ux-modal-chico" id="m-meta">
        <form data-enviar="meta" novalidate>
            ${cabecera('Meta por persona')}
            <div class="ux-modal-cuerpo"><div class="ux-form">
                ${cajaError()}
                <div class="ux-campo"><label for="m-valor">Meta por persona ($)</label>
                    <input class="ux-input" id="m-valor" name="valor" type="number" inputmode="decimal" min="1" step="any" required>
                    <span class="ux-ayuda">La meta global es esta cifra por cada integrante.</span></div>
            </div></div>
            <div class="ux-modal-pie"><button type="button" class="ux-btn ux-btn-borde" data-cerrar>Cancelar</button>
                <button class="ux-btn" type="submit"><i class="fa-solid fa-floppy-disk"></i>Guardar</button></div>
        </form>
    </dialog>`;
}

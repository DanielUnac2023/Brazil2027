// Inicio, pantalla de un proyecto de ahorro, su historial y sus modales.

import { ICONOS_PROYECTO, INTEGRANTES } from '../constantes.js';
import { aportesDe, aportesSinProyecto, estado, proyectoPorId, resumen, hayQueMigrar } from '../ahorros.js';
import { sesion } from '../sesion.js';
import { cajaError, escapar, fechaHora, moneda, porcentaje } from '../ui.js';

const cargando = '<div class="ux-vacio"><i class="fa-solid fa-spinner fa-spin"></i>Cargando…</div>';
const textoModo = (p) => (p.modo === 'total_compartido' ? 'Total compartido' : 'Cada uno su meta');
const esCreador = (p) => p.creado_por === sesion.integrante;

const tarjetaPersona = (persona) => `
    <div class="ux-card ux-integrante">
        <div class="ux-integrante-cab">
            <span class="ux-integrante-nombre"><span class="ux-avatar">${escapar(persona.nombre[0])}</span>${escapar(persona.nombre)}</span>
            ${persona.nombre === sesion.integrante ? '<span class="ux-estado ux-estado-azul">Tú</span>' : ''}
        </div>
        <div class="ux-cifra-sm">${moneda(persona.total)}</div>
        <div class="ux-progreso ux-mt-sm"><span data-ancho="${persona.porcentaje}"></span></div>
        <div class="ux-progreso-meta">
            <span>${persona.meta > 0 ? porcentaje(persona.porcentaje) : 'Sin cuota'}</span>
            <span>de ${moneda(persona.meta)}${persona.reparto !== null ? ` (${porcentaje(persona.reparto)})` : ''}</span>
        </div>
    </div>`;

const avisoMigracion = () => `
    <div class="ux-aviso ux-aviso-pendiente">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <div>
            <strong>Hay ${aportesSinProyecto().length} aportes de Brazil 2027 por actualizar</strong>
            <span>Hasta que se actualicen no se puede aportar. Descarga un respaldo y confirma, toma un minuto.</span>
            <div class="ux-mt-sm"><button class="ux-btn ux-btn-sm" data-accion="abrir-migracion"><i class="fa-solid fa-wand-magic-sparkles"></i>Actualizar datos</button></div>
        </div>
    </div>`;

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

export function vistaInicio() {
    const saludo = `
    <div class="ux-pagina">
        <div><h1>Hola, ${escapar(sesion.integrante)}</h1><p>Esto es lo que la familia tiene en marcha.</p></div>
        <div class="ux-acciones"><button class="ux-btn" data-accion="abrir-proyecto"><i class="fa-solid fa-plus"></i>Nuevo proyecto</button></div>
    </div>`;
    if (!estado.cargado) return saludo + cargando;

    const activos = estado.proyectos.filter((p) => p.estado !== 'archivado');
    const archivados = estado.proyectos.filter((p) => p.estado === 'archivado');
    const nuevo = `
        <button class="ux-card ux-nav-card ux-nav-card-nuevo" data-accion="abrir-proyecto">
            <div><i class="fa-solid fa-plus"></i><div>Nuevo proyecto de ahorro</div></div>
        </button>`;
    return `${saludo}
    ${hayQueMigrar() ? avisoMigracion() : ''}
    <h2 class="ux-etiqueta">Ahorros</h2>
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">${activos.map(tarjetaProyecto).join('')}${nuevo}</div>
    ${archivados.length ? `
    <h2 class="ux-etiqueta ux-mt">Archivados</h2>
    <div class="ux-rejilla ux-rejilla-3 ux-mt-sm">${archivados.map(tarjetaProyecto).join('')}</div>` : ''}`;
}

export function vistaAhorro(id) {
    if (!estado.cargado) return cargando;
    const proyecto = proyectoPorId(id);
    if (!proyecto) {
        return `<div class="ux-vacio"><i class="fa-solid fa-circle-question"></i>Este proyecto no existe.<div class="ux-mt-sm"><a class="ux-btn ux-btn-borde" href="#/inicio">Volver al inicio</a></div></div>`;
    }
    const r = resumen(proyecto);
    const archivado = proyecto.estado === 'archivado';
    const compartido = proyecto.modo === 'total_compartido';
    const descripcion = compartido
        ? `Meta total de ${moneda(proyecto.meta)} repartida entre la familia.`
        : `Cada uno ahorra su meta de ${moneda(proyecto.meta)}.`;
    const gestion = esCreador(proyecto) ? `
    <div class="ux-fila ux-mt ux-fin">
        <button class="ux-btn ux-btn-borde ux-btn-sm" data-accion="abrir-proyecto" data-id="${escapar(proyecto.id)}"><i class="fa-solid fa-pen"></i>Editar proyecto</button>
        <button class="ux-btn ux-btn-borde ux-btn-sm" data-accion="archivar-proyecto" data-id="${escapar(proyecto.id)}"><i class="fa-solid ${archivado ? 'fa-box-open' : 'fa-box-archive'}"></i>${archivado ? 'Reactivar' : 'Archivar'}</button>
    </div>` : '';

    return `
    <div class="ux-pagina">
        <div>
            <h1><i class="fa-solid ${escapar(proyecto.icono || 'fa-piggy-bank')}"></i> ${escapar(proyecto.nombre)}${archivado ? ' <span class="ux-estado ux-estado-gris">Archivado</span>' : ''}</h1>
            <p>${descripcion}</p>
        </div>
        <div class="ux-acciones">
            <button class="ux-btn ux-btn-borde" data-accion="abrir-historial"><i class="fa-solid fa-clock-rotate-left"></i>Historial</button>
            ${archivado ? '' : `<button class="ux-btn" data-accion="abrir-aporte" data-proyecto="${escapar(proyecto.id)}"><i class="fa-solid fa-plus"></i>Aportar</button>`}
        </div>
    </div>

    <div class="ux-card"><div class="ux-card-cuerpo ux-centro">
        <div class="ux-etiqueta">${compartido ? 'Meta total compartida' : 'Meta global colectiva'}</div>
        <div class="ux-cifra">${moneda(r.total)}</div>
        <div class="ux-progreso ux-mt-sm"><span data-ancho="${r.porcentaje}"></span></div>
        <div class="ux-progreso-meta"><span>${porcentaje(r.porcentaje)} de ${moneda(r.metaGlobal)}</span><span>Faltan ${moneda(r.faltan)}</span></div>
    </div></div>

    <h2 class="ux-etiqueta ux-mt">Por integrante</h2>
    <div class="ux-rejilla ux-rejilla-4 ux-mt-sm">${r.personas.map(tarjetaPersona).join('')}</div>
    ${gestion}`;
}

// Lista del modal de historial de un proyecto: solo los aportes propios se editan o eliminan.
export function historialHtml(idProyecto) {
    const aportes = aportesDe(idProyecto);
    if (aportes.length === 0) return '<div class="ux-vacio"><i class="fa-solid fa-piggy-bank"></i>Aún no hay aportes.</div>';
    const archivado = proyectoPorId(idProyecto)?.estado === 'archivado';
    return `<div class="ux-lista">${aportes.map((a) => {
        const propio = a.nombre === sesion.integrante;
        const id = escapar(a.id);
        const acciones = propio ? `
            ${archivado ? '' : `<button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-accion="abrir-aporte" data-id="${id}" title="Editar"><i class="fa-solid fa-pen"></i></button>`}
            <button class="ux-btn ux-btn-peligro-borde ux-btn-sm ux-btn-icono" data-accion="eliminar-aporte" data-id="${id}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>` : '';
        return `
        <div class="ux-lista-item">
            <div><span class="ux-fuerte">${escapar(a.nombre)}</span><span class="ux-secundario">${escapar(fechaHora(a.created_at))}</span></div>
            <div class="ux-lista-der"><span class="ux-monto">+${moneda(a.monto)}</span>${acciones}</div>
        </div>`;
    }).join('')}</div>`;
}

const cabecera = (titulo, idTitulo = '') => `
    <div class="ux-modal-cab"><h2${idTitulo ? ` id="${idTitulo}"` : ''}>${titulo}</h2>
        <button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>`;

const pie = (textoGuardar = 'Guardar') => `
    <div class="ux-modal-pie"><button type="button" class="ux-btn ux-btn-borde" data-cerrar>Cancelar</button>
        <button class="ux-btn" type="submit"><i class="fa-solid fa-floppy-disk"></i>${textoGuardar}</button></div>`;

const iconos = ICONOS_PROYECTO.map((i, n) => `
    <label><input type="radio" name="icono" value="${i.clase}"${n === 0 ? ' checked' : ''}><span><i class="fa-solid ${i.clase}"></i> ${i.nombre}</span></label>`).join('');

const camposReparto = INTEGRANTES.map((nombre) => `
    <div class="ux-campo"><label for="r-${nombre}">${escapar(nombre)} (%)</label>
        <input class="ux-input" id="r-${nombre}" name="reparto_${nombre}" type="number" inputmode="decimal" min="0" max="100" step="any" data-reparto value="${100 / INTEGRANTES.length}"></div>`).join('');

// Modales fijos: se crean una vez y solo cambian sus campos, para no cerrarse con cada cambio en vivo.
export function modalesAhorro() {
    return `
    <dialog class="ux-modal ux-modal-chico" id="m-aporte">
        <form data-enviar="aporte" novalidate>
            ${cabecera('Registrar aporte', 'm-aporte-titulo')}
            <div class="ux-modal-cuerpo"><div class="ux-form">
                ${cajaError()}
                <input type="hidden" name="id">
                <input type="hidden" name="proyecto">
                <div class="ux-aviso"><i class="fa-solid fa-circle-info"></i><div><strong>Aportas como ${escapar(sesion.integrante)}</strong><span id="m-aporte-proyecto"></span></div></div>
                <div class="ux-campo"><label for="a-monto">Monto ($)</label>
                    <input class="ux-input" id="a-monto" name="monto" type="number" inputmode="decimal" min="1" step="any" placeholder="Ej: 150000" required></div>
            </div></div>
            ${pie()}
        </form>
    </dialog>

    <dialog class="ux-modal ux-modal-ancho" id="m-historial"><div class="ux-modal-flex">
        ${cabecera('Historial de aportes')}
        <div class="ux-modal-cuerpo" id="historial-lista"></div>
    </div></dialog>

    <dialog class="ux-modal" id="m-proyecto">
        <form data-enviar="proyecto" novalidate>
            ${cabecera('Nuevo proyecto', 'm-proyecto-titulo')}
            <div class="ux-modal-cuerpo"><div class="ux-form">
                ${cajaError()}
                <input type="hidden" name="id">
                <div class="ux-campo"><label for="p-nombre">Nombre</label>
                    <input class="ux-input" id="p-nombre" name="nombre" maxlength="60" placeholder="Ej: Carro nuevo" required></div>
                <div class="ux-campo"><label>Ícono</label><div class="ux-opciones">${iconos}</div></div>
                <div class="ux-campo"><label>¿Cómo se ahorra?</label>
                    <div class="ux-opciones" data-modo>
                        <label><input type="radio" name="modo" value="por_persona" checked><span>Cada uno su meta</span></label>
                        <label><input type="radio" name="modo" value="total_compartido"><span>Total compartido</span></label>
                    </div></div>
                <div class="ux-campo"><label for="p-meta" id="p-meta-etiqueta">Meta por persona ($)</label>
                    <input class="ux-input" id="p-meta" name="meta" type="number" inputmode="decimal" min="1" step="any" placeholder="Ej: 6000000" required>
                    <span class="ux-ayuda" id="p-meta-ayuda">Cada integrante ahorra esta cifra.</span></div>
                <div id="bloque-reparto" hidden>
                    <div class="ux-campo"><label>Porcentaje que ahorra cada uno</label>
                        <span class="ux-ayuda">Debe sumar 100. Por defecto es el mismo para todos.</span></div>
                    <div class="ux-rejilla ux-rejilla-2 ux-mt-sm">${camposReparto}</div>
                    <div class="ux-ayuda ux-mt-sm" id="reparto-suma"></div>
                </div>
            </div></div>
            ${pie()}
        </form>
    </dialog>

    <dialog class="ux-modal ux-modal-chico" id="m-migracion"><div class="ux-modal-flex">
        ${cabecera('Actualizar datos de Brazil 2027')}
        <div class="ux-modal-cuerpo"><div class="ux-form">
            <p>Los ahorros pasan a organizarse por proyecto. Los aportes y la meta de Brazil 2027 se conservan tal cual: solo se les asigna su proyecto.</p>
            <div class="ux-aviso"><i class="fa-solid fa-circle-info"></i><div>
                <strong>Paso 1: descarga un respaldo</strong>
                <span>Guarda un archivo con todos los aportes y la meta actuales, por si algún día se necesitan.</span>
                <div class="ux-mt-sm"><button type="button" class="ux-btn ux-btn-borde ux-btn-sm" data-accion="descargar-respaldo"><i class="fa-solid fa-download"></i>Descargar respaldo</button></div>
            </div></div>
            <div class="ux-aviso ux-aviso-pendiente"><i class="fa-solid fa-triangle-exclamation"></i><div>
                <strong>Paso 2: actualizar</strong>
                <span id="migracion-detalle">Se habilita después de descargar el respaldo.</span>
            </div></div>
            <form data-enviar="migracion" novalidate>
                ${cajaError()}
                <div class="ux-modal-pie"><button type="button" class="ux-btn ux-btn-borde" data-cerrar>Ahora no</button>
                    <button class="ux-btn" type="submit" id="boton-migrar" disabled><i class="fa-solid fa-wand-magic-sparkles"></i>Actualizar ahora</button></div>
            </form>
        </div></div>
    </div></dialog>`;
}

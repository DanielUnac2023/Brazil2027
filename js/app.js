// Arranque: decide qué pantalla mostrar según la sesión y conecta los eventos.

import './firebase.js';
import { INTEGRANTES, META_BRAZIL_POR_DEFECTO, NOMBRE_APP } from './constantes.js';
import * as ahorros from './ahorros.js';
import * as pendientes from './pendientes.js';
import { rutaActual } from './router.js';
import { alCambiarSesion, cerrarSesion, completarPerfil, iniciarSesion, mensajeDe, reenviarClave, registrar, sesion } from './sesion.js';
import { abrirModal, alEnviar, alHacerClic, aviso, cerrarModal, confirmar, ejecutar, iniciarEventos, mostrarError } from './ui.js';
import { cargandoHtml, vistaLogin, vistaPerfil, vistaRegistro } from './vistas/acceso.js';
import { historialHtml, vistaAhorro } from './vistas/ahorro.js';
import { vistaInicio } from './vistas/inicio.js';
import { alternarMenu, marcoApp, menuHtml } from './vistas/marco.js';
import {
    actualizarPendientes, categoriasHtml, guardarVista, opcionesCategoria, opcionesResponsable,
    vistaGuardada, vistaHistorial, vistaPendientes,
} from './vistas/pendientes.js';

const raiz = document.getElementById('raiz');
let marcoPuesto = false;
let vistaPendientesActual = vistaGuardada();
let filtrosAbiertos = false;
let panelHome = 'ahorros';

const titulo = (pagina) => { document.title = `${NOMBRE_APP} - ${pagina}`; };

function fijarAnchos() {
    document.querySelectorAll('[data-ancho]').forEach((el) => { el.style.width = el.dataset.ancho + '%'; });
}

// Pinta el contenido de la ruta actual (se llama al navegar y cuando llegan datos en vivo).
function pintar() {
    const ruta = rutaActual();
    const contenido = document.getElementById('contenido');
    if (!contenido) return;

    document.getElementById('menu-nav').innerHTML = menuHtml(ruta);

    if (ruta.nombre === 'ahorro') {
        titulo(`Ahorro ${ahorros.proyectoPorId(ruta.id)?.nombre ?? ''}`.trim());
        contenido.innerHTML = vistaAhorro(ruta.id);
        document.getElementById('historial-lista').innerHTML = historialHtml(ruta.id);
    } else if (ruta.nombre === 'pendientes') {
        titulo('Pendientes');
        // Con datos en vivo solo se repinta la lista, así el buscador no pierde el foco.
        if (contenido.dataset.pantalla !== 'pendientes' || !actualizarPendientes(vistaPendientesActual)) {
            contenido.innerHTML = vistaPendientes(vistaPendientesActual, filtrosAbiertos);
        }
    } else if (ruta.nombre === 'historial') {
        titulo('Pendientes completados');
        contenido.innerHTML = vistaHistorial();
    } else {
        titulo('Inicio');
        contenido.innerHTML = vistaInicio(panelHome);
        restaurarPanelHome();
    }
    contenido.dataset.pantalla = ruta.nombre;
    document.getElementById('categorias-lista').innerHTML = categoriasHtml();
    fijarAnchos();
}

/* ---------- Home: paneles deslizables ---------- */

const indicePanel = (panel) => (panel === 'pendientes' ? 1 : 0);

// Con datos en vivo el Home se pinta de nuevo; se vuelve al panel en el que estaba el usuario.
function restaurarPanelHome() {
    const contenedor = document.getElementById('home-deslizable');
    if (contenedor) contenedor.scrollLeft = indicePanel(panelHome) * contenedor.clientWidth;
}

function marcarPestana(panel) {
    document.querySelectorAll('[data-accion="panel-home"]').forEach((b) => b.classList.toggle('activo', b.dataset.panel === panel));
}

let ignorarScrollHasta = 0;

alHacerClic('panel-home', (boton) => {
    panelHome = boton.dataset.panel;
    marcarPestana(panelHome);
    const contenedor = document.getElementById('home-deslizable');
    ignorarScrollHasta = Date.now() + 700; // durante la animación llegan scrolls intermedios que no deben cambiar la pestaña
    contenedor?.scrollTo({ left: indicePanel(panelHome) * contenedor.clientWidth, behavior: 'smooth' });
});

// El scroll no burbujea: se escucha en captura para saber cuándo el usuario desliza con el dedo.
document.addEventListener('scroll', (e) => {
    if (e.target.id !== 'home-deslizable' || e.target.clientWidth === 0 || Date.now() < ignorarScrollHasta) return;
    const panel = e.target.scrollLeft > e.target.clientWidth / 2 ? 'pendientes' : 'ahorros';
    if (panel === panelHome) return;
    panelHome = panel;
    marcarPestana(panel);
}, true);

// Si se gira el celular o se cambia el tamaño, la lista compacta y la vista de tarjetas cambian de lugar.
window.matchMedia('(max-width: 767px)').addEventListener('change', () => repintarCompleto());

alHacerClic('alternar-filtros', (boton) => {
    filtrosAbiertos = !boton.closest('.ux-filtros').classList.contains('abierto');
    boton.closest('.ux-filtros').classList.toggle('abierto', filtrosAbiertos);
});

// Para cuando cambian los controles de la pantalla y no solo los datos.
function repintarCompleto() {
    const contenido = document.getElementById('contenido');
    if (contenido) contenido.dataset.pantalla = '';
    pintar();
}

function render() {
    if (sesion.cargando) { raiz.innerHTML = cargandoHtml; return; }

    if (!sesion.usuario) {
        ahorros.detener();
        pendientes.detener();
        marcoPuesto = false;
        const registro = rutaActual().nombre === 'registro';
        titulo(registro ? 'Crear cuenta' : 'Iniciar sesión');
        raiz.innerHTML = registro ? vistaRegistro() : vistaLogin();
        return;
    }

    if (!sesion.integrante) {
        ahorros.detener();
        pendientes.detener();
        marcoPuesto = false;
        titulo('Un último paso');
        raiz.innerHTML = vistaPerfil();
        return;
    }

    if (!marcoPuesto) {
        raiz.innerHTML = marcoApp();
        marcoPuesto = true;
        const alFallar = () => aviso('No se pudieron leer los datos. Revisa tu conexión o tus permisos.', 'error');
        ahorros.iniciar(pintar, alFallar);
        pendientes.iniciar(pintar, alFallar);
    }
    pintar();
}

alCambiarSesion(render);
window.addEventListener('hashchange', () => {
    alternarMenu(false);
    render();
});

/* ---------- Eventos ---------- */

alHacerClic('menu', () => alternarMenu(true));
alHacerClic('menu-cerrar', () => alternarMenu(false));
alHacerClic('salir', () => cerrarSesion());

alHacerClic('olvide', async () => {
    const correo = document.getElementById('correo')?.value.trim();
    const formulario = document.querySelector('form[data-enviar="login"]');
    if (!correo) { mostrarError(formulario, 'Escribe tu correo y vuelve a pulsar "Olvidé mi contraseña".'); return; }
    try {
        await reenviarClave(correo);
        mostrarError(formulario, '');
        aviso('Si el correo existe, te enviamos un enlace para cambiar la contraseña.');
    } catch (error) {
        mostrarError(formulario, mensajeDe(error));
    }
});

alEnviar('login', (f) => {
    const datos = new FormData(f);
    return ejecutar(f, () => iniciarSesion(datos.get('correo').trim(), datos.get('clave')), mensajeDe);
});

alEnviar('registro', (f) => {
    const datos = new FormData(f);
    const valores = {
        correo: datos.get('correo').trim(),
        clave: datos.get('clave'),
        integrante: datos.get('integrante'),
        codigo: datos.get('codigo').trim(),
    };
    return ejecutar(f, async () => {
        if (!valores.correo || !valores.clave || !valores.integrante || !valores.codigo) {
            throw Object.assign(new Error('incompleto'), { code: 'app/datos-incompletos' });
        }
        await registrar(valores);
    }, mensajeDe);
});

alEnviar('perfil', (f) => {
    const datos = new FormData(f);
    return ejecutar(f, () => completarPerfil({ integrante: datos.get('integrante'), codigo: datos.get('codigo').trim() }), mensajeDe);
});

/* ---------- Aportes ---------- */

alHacerClic('abrir-historial', () => abrirModal('m-historial'));

alHacerClic('abrir-aporte', (boton) => {
    const formulario = document.querySelector('#m-aporte form');
    const id = boton.dataset.id || '';
    const aporte = ahorros.estado.aportes.find((a) => a.id === id);
    const proyecto = ahorros.proyectoPorId(aporte ? aporte.proyecto_id : boton.dataset.proyecto);
    if (!proyecto) return;
    formulario.reset();
    mostrarError(formulario, '');
    formulario.elements.id.value = id;
    formulario.elements.proyecto.value = proyecto.id;
    formulario.elements.monto.value = aporte ? aporte.monto : '';
    document.getElementById('m-aporte-titulo').textContent = aporte ? 'Editar aporte' : 'Registrar aporte';
    document.getElementById('m-aporte-proyecto').textContent = `Proyecto: ${proyecto.nombre}`;
    cerrarModal('m-historial');
    abrirModal('m-aporte');
});

alEnviar('aporte', (f) => {
    const monto = parseFloat(f.elements.monto.value);
    const id = f.elements.id.value;
    const proyecto = ahorros.proyectoPorId(f.elements.proyecto.value);
    return ejecutar(f, async () => {
        if (!(monto > 0)) throw new Error('Ingresa un monto mayor que cero.');
        if (!proyecto || proyecto.estado === 'archivado') throw new Error('Este proyecto está archivado.');
        if (id) await ahorros.editarAporte(id, monto);
        else await ahorros.crearAporte(proyecto.id, sesion.integrante, monto);
        cerrarModal('m-aporte');
        aviso(id ? 'Aporte modificado.' : '¡Aporte registrado!');
    }, (e) => (e.code ? 'No se pudo guardar el aporte.' : e.message));
});

alHacerClic('eliminar-aporte', async (boton) => {
    const aporte = ahorros.estado.aportes.find((a) => a.id === boton.dataset.id);
    if (!aporte || aporte.nombre !== sesion.integrante) return;
    const acepta = await confirmar({ titulo: `¿Eliminar este aporte de $${aporte.monto.toLocaleString('es-CO')}?` });
    if (!acepta) return;
    try {
        await ahorros.eliminarAporte(aporte.id);
        aviso('Aporte eliminado.');
    } catch (error) {
        aviso('No se pudo eliminar el aporte.', 'error');
    }
});

/* ---------- Proyectos ---------- */

const modoDe = (formulario) => formulario.elements.modo.value;
const repartoDe = (formulario) => Object.fromEntries(INTEGRANTES.map((n) => [n, parseFloat(formulario.elements['reparto_' + n].value) || 0]));
const sumaDe = (reparto) => Math.round(Object.values(reparto).reduce((a, b) => a + b, 0) * 100) / 100;

// Muestra u oculta el reparto y ajusta los textos según el modo elegido.
function ajustarFormularioProyecto(formulario) {
    const compartido = modoDe(formulario) === 'total_compartido';
    document.getElementById('bloque-reparto').hidden = !compartido;
    document.getElementById('p-meta-etiqueta').textContent = compartido ? 'Meta total del proyecto ($)' : 'Meta por persona ($)';
    document.getElementById('p-meta-ayuda').textContent = compartido
        ? 'Es la cifra que ahorra toda la familia junta.'
        : 'Cada integrante ahorra esta cifra.';
    const suma = sumaDe(repartoDe(formulario));
    const caja = document.getElementById('reparto-suma');
    caja.textContent = `Suma actual: ${suma} %`;
    caja.style.color = suma === 100 ? '' : 'var(--danger-text)';
}

alHacerClic('abrir-proyecto', (boton) => {
    const formulario = document.querySelector('#m-proyecto form');
    const proyecto = ahorros.proyectoPorId(boton.dataset.id);
    formulario.reset();
    mostrarError(formulario, '');
    formulario.elements.id.value = proyecto?.id ?? '';
    document.getElementById('m-proyecto-titulo').textContent = proyecto ? 'Editar proyecto' : 'Nuevo proyecto';
    if (proyecto) {
        formulario.elements.nombre.value = proyecto.nombre;
        formulario.elements.icono.value = proyecto.icono || 'fa-piggy-bank';
        formulario.elements.modo.value = proyecto.modo;
        formulario.elements.meta.value = proyecto.meta;
        INTEGRANTES.forEach((n) => { formulario.elements['reparto_' + n].value = proyecto.reparto?.[n] ?? 0; });
    }
    ajustarFormularioProyecto(formulario);
    abrirModal('m-proyecto');
});

document.addEventListener('input', (e) => {
    if (e.target.closest?.('#m-proyecto [data-reparto]')) ajustarFormularioProyecto(e.target.form);
});
document.addEventListener('change', (e) => {
    if (e.target.closest?.('#m-proyecto [data-modo]')) ajustarFormularioProyecto(e.target.form);
});

alEnviar('proyecto', (f) => {
    const id = f.elements.id.value;
    const datos = {
        nombre: f.elements.nombre.value.trim(),
        icono: f.elements.icono.value,
        modo: modoDe(f),
        meta: parseFloat(f.elements.meta.value),
        reparto: repartoDe(f),
    };
    return ejecutar(f, async () => {
        if (!datos.nombre) throw new Error('Escribe un nombre para el proyecto.');
        if (!(datos.meta > 0)) throw new Error('Ingresa una meta mayor que cero.');
        if (datos.modo === 'total_compartido' && sumaDe(datos.reparto) !== 100) {
            throw new Error(`Los porcentajes deben sumar 100 (ahora suman ${sumaDe(datos.reparto)}).`);
        }
        if (id) {
            await ahorros.editarProyecto(id, datos);
        } else {
            await ahorros.crearProyecto(datos, sesion.integrante);
        }
        cerrarModal('m-proyecto');
        aviso(id ? 'Proyecto actualizado.' : 'Proyecto creado.');
    }, (e) => (e.code ? 'No se pudo guardar el proyecto.' : e.message));
});

alHacerClic('archivar-proyecto', async (boton) => {
    const proyecto = ahorros.proyectoPorId(boton.dataset.id);
    if (!proyecto || proyecto.creado_por !== sesion.integrante) return;
    const archivar = proyecto.estado !== 'archivado';
    const acepta = await confirmar({
        titulo: archivar ? `¿Archivar "${proyecto.nombre}"?` : `¿Reactivar "${proyecto.nombre}"?`,
        detalle: archivar ? 'No se podrán registrar aportes nuevos. El historial se conserva y se puede reactivar.' : 'Volverán a poder registrarse aportes.',
        icono: archivar ? 'fa-box-archive' : 'fa-box-open',
        aceptar: archivar ? 'Archivar' : 'Reactivar',
        peligro: false,
    });
    if (!acepta) return;
    try {
        await ahorros.cambiarEstadoProyecto(proyecto.id, archivar ? 'archivado' : 'activo');
        aviso(archivar ? 'Proyecto archivado.' : 'Proyecto reactivado.');
    } catch (error) {
        aviso('No se pudo cambiar el estado del proyecto.', 'error');
    }
});

/* ---------- Migración de Brazil 2027 ---------- */

alHacerClic('abrir-migracion', () => {
    const formulario = document.querySelector('#m-migracion form');
    mostrarError(formulario, '');
    document.getElementById('boton-migrar').disabled = true;
    document.getElementById('migracion-detalle').textContent = 'Se habilita después de descargar el respaldo.';
    abrirModal('m-migracion');
});

alHacerClic('descargar-respaldo', () => {
    const enlace = document.createElement('a');
    const archivo = new Blob([ahorros.respaldoJson()], { type: 'application/json' });
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = `respaldo-family-pro-${new Date().toISOString().slice(0, 10)}.json`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    const total = ahorros.aportesSinProyecto().length;
    const meta = ahorros.estado.metaOrigen || META_BRAZIL_POR_DEFECTO;
    document.getElementById('migracion-detalle').textContent =
        `Se creará el proyecto Brazil 2027 con meta de $${meta.toLocaleString('es-CO')} por persona y se asignarán ${total} aportes.`;
    document.getElementById('boton-migrar').disabled = false;
});

alEnviar('migracion', (f) => ejecutar(f, async () => {
    if (!ahorros.hayQueMigrar()) { cerrarModal('m-migracion'); return; }
    await ahorros.migrar(sesion.integrante);
    cerrarModal('m-migracion');
    aviso('Datos actualizados. Ya puedes aportar a Brazil 2027.');
}, () => 'No se pudo actualizar. Tus datos no cambiaron; revisa la conexión e inténtalo de nuevo.'));

/* ---------- Pendientes ---------- */

alHacerClic('vista', (boton) => {
    vistaPendientesActual = boton.dataset.vista === 'tarjetas' ? 'tarjetas' : 'tabla';
    guardarVista(vistaPendientesActual);
    repintarCompleto();
});

// Los filtros actúan al escribir o elegir, sin botón de aplicar.
document.addEventListener('input', (e) => {
    const clave = e.target.dataset?.filtro;
    if (!clave || !(clave in pendientes.filtros) || e.target.tagName === 'BUTTON') return;
    pendientes.filtros[clave] = e.target.value;
    actualizarPendientes(vistaPendientesActual);
});

alHacerClic('quitar-filtro', (boton) => {
    pendientes.filtros[boton.dataset.filtro] = '';
    repintarCompleto();
});

alHacerClic('restablecer-filtros', () => {
    pendientes.restablecerFiltros();
    repintarCompleto();
});

alHacerClic('abrir-pendiente', (boton) => {
    if (pendientes.estado.categorias.length === 0) { aviso('Las categorías todavía se están cargando. Inténtalo de nuevo.', 'error'); return; }
    const formulario = document.querySelector('#m-pendiente form');
    const pendiente = pendientes.estado.pendientes.find((p) => p.id === boton.dataset.id);
    formulario.reset();
    mostrarError(formulario, '');
    formulario.elements.id.value = pendiente?.id ?? '';
    formulario.elements.categoria_id.innerHTML = opcionesCategoria(pendiente?.categoria_id);
    formulario.elements.responsable.innerHTML = opcionesResponsable(pendiente?.responsable ?? sesion.integrante);
    document.getElementById('m-pendiente-titulo').textContent = pendiente ? 'Editar pendiente' : 'Nuevo pendiente';
    // Eliminar vive aquí porque en celular la fila solo muestra Completar; solo lo ve quien lo registró.
    const eliminar = document.getElementById('m-pendiente-eliminar');
    eliminar.hidden = !(pendiente && pendiente.registrado_por === sesion.integrante);
    eliminar.dataset.id = pendiente?.id ?? '';
    if (pendiente) {
        formulario.elements.descripcion.value = pendiente.descripcion;
        formulario.elements.justificacion.value = pendiente.justificacion;
        formulario.elements.prioridad.value = pendiente.prioridad;
        formulario.elements.fecha_limite.value = pendiente.fecha_limite ?? '';
    }
    abrirModal('m-pendiente');
});

alEnviar('pendiente', (f) => {
    const id = f.elements.id.value;
    const datos = {
        descripcion: f.elements.descripcion.value.trim(),
        justificacion: f.elements.justificacion.value.trim(),
        categoria_id: f.elements.categoria_id.value,
        responsable: f.elements.responsable.value,
        prioridad: f.elements.prioridad.value,
        fecha_limite: f.elements.fecha_limite.value,
    };
    return ejecutar(f, async () => {
        if (!datos.descripcion) throw new Error('Escribe qué hay que hacer.');
        if (!datos.categoria_id) throw new Error('Elige una categoría.');
        if (!datos.justificacion) throw new Error('Cuenta por qué hay que hacerlo.');
        if (id) await pendientes.editarPendiente(id, datos);
        else await pendientes.crearPendiente(datos, sesion.integrante);
        cerrarModal('m-pendiente');
        aviso(id ? 'Pendiente actualizado.' : 'Pendiente registrado.');
    }, (e) => (e.code ? 'No se pudo guardar el pendiente.' : e.message));
});

alHacerClic('completar-pendiente', async (boton) => {
    const pendiente = pendientes.estado.pendientes.find((p) => p.id === boton.dataset.id);
    if (!pendiente) return;
    const acepta = await confirmar({
        titulo: `¿Marcar «${pendiente.descripcion}» como completado?`,
        detalle: `Quedará en el historial a nombre de ${sesion.integrante}. Podrás reabrirlo si hace falta.`,
        icono: 'fa-check', aceptar: 'Completar', peligro: false, exito: true,
    });
    if (!acepta) return;
    try {
        await pendientes.completarPendiente(pendiente.id, sesion.integrante);
        aviso('Pendiente completado.');
    } catch (error) {
        aviso('No se pudo completar el pendiente.', 'error');
    }
});

alHacerClic('reabrir-pendiente', async (boton) => {
    const pendiente = pendientes.estado.pendientes.find((p) => p.id === boton.dataset.id);
    if (!pendiente) return;
    const acepta = await confirmar({
        titulo: `¿Reabrir «${pendiente.descripcion}»?`,
        detalle: 'Volverá a la lista de activos y se quitará quién lo completó.',
        icono: 'fa-rotate-left', aceptar: 'Reabrir', peligro: false,
    });
    if (!acepta) return;
    try {
        await pendientes.reabrirPendiente(pendiente.id);
        aviso('Pendiente reabierto.');
    } catch (error) {
        aviso('No se pudo reabrir el pendiente.', 'error');
    }
});

alHacerClic('eliminar-pendiente', async (boton) => {
    const pendiente = pendientes.estado.pendientes.find((p) => p.id === boton.dataset.id);
    if (!pendiente || pendiente.registrado_por !== sesion.integrante) return;
    const acepta = await confirmar({ titulo: `¿Eliminar «${pendiente.descripcion}»?` });
    if (!acepta) return;
    try {
        await pendientes.eliminarPendiente(pendiente.id);
        cerrarModal('m-pendiente');
        aviso('Pendiente eliminado.');
    } catch (error) {
        aviso('No se pudo eliminar el pendiente.', 'error');
    }
});

/* ---------- Categorías ---------- */

function reiniciarFormularioCategoria() {
    const formulario = document.querySelector('#m-categorias form');
    formulario.reset();
    mostrarError(formulario, '');
    formulario.elements.id.value = '';
    document.getElementById('c-etiqueta').textContent = 'Nueva categoría';
    document.getElementById('c-guardar').innerHTML = '<i class="fa-solid fa-plus"></i>Agregar';
    document.getElementById('c-cancelar-fila').hidden = true;
    return formulario;
}

alHacerClic('abrir-categorias', () => {
    reiniciarFormularioCategoria();
    abrirModal('m-categorias');
});

alHacerClic('editar-categoria', (boton) => {
    const categoria = pendientes.categoriaPorId(boton.dataset.id);
    if (!categoria) return;
    const formulario = reiniciarFormularioCategoria();
    formulario.elements.id.value = categoria.id;
    formulario.elements.nombre.value = categoria.nombre;
    document.getElementById('c-etiqueta').textContent = `Renombrar «${categoria.nombre}»`;
    document.getElementById('c-guardar').innerHTML = '<i class="fa-solid fa-floppy-disk"></i>Guardar';
    document.getElementById('c-cancelar-fila').hidden = false;
    formulario.elements.nombre.focus();
});

alHacerClic('cancelar-categoria', () => reiniciarFormularioCategoria());

alEnviar('categoria', (f) => {
    const id = f.elements.id.value;
    const nombre = f.elements.nombre.value.trim();
    return ejecutar(f, async () => {
        if (!nombre) throw new Error('Escribe el nombre de la categoría.');
        if (id) await pendientes.renombrarCategoria(id, nombre);
        else await pendientes.crearCategoria(nombre);
        reiniciarFormularioCategoria();
        aviso(id ? 'Categoría renombrada.' : 'Categoría agregada.');
    }, (e) => (e.code ? 'No se pudo guardar la categoría.' : e.message));
});

alHacerClic('eliminar-categoria', async (boton) => {
    const categoria = pendientes.categoriaPorId(boton.dataset.id);
    if (!categoria) return;
    const usos = pendientes.usosDeCategoria(categoria.id);
    if (usos > 0) {
        aviso(`«${categoria.nombre}» ${usos === 1 ? 'la usa 1 pendiente' : `la usan ${usos} pendientes`}; no se puede eliminar.`, 'error');
        return;
    }
    const acepta = await confirmar({ titulo: `¿Eliminar la categoría «${categoria.nombre}»?` });
    if (!acepta) return;
    try {
        await pendientes.eliminarCategoria(categoria.id);
        aviso('Categoría eliminada.');
    } catch (error) {
        aviso(error.code ? 'No se pudo eliminar la categoría.' : error.message, 'error');
    }
});

iniciarEventos();
render();

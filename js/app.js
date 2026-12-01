// Arranque: decide qué pantalla mostrar según la sesión y conecta los eventos.

import './firebase.js';
import { NOMBRE_APP, PROYECTO_ACTUAL } from './constantes.js';
import * as ahorros from './ahorros.js';
import { rutaActual } from './router.js';
import { alCambiarSesion, cerrarSesion, completarPerfil, iniciarSesion, mensajeDe, reenviarClave, registrar, sesion } from './sesion.js';
import { abrirModal, alEnviar, alHacerClic, aviso, cerrarModal, confirmar, ejecutar, iniciarEventos, mostrarError } from './ui.js';
import { cargandoHtml, vistaLogin, vistaPerfil, vistaRegistro } from './vistas/acceso.js';
import { historialHtml, vistaAhorro, vistaInicio } from './vistas/ahorro.js';
import { alternarMenu, marcoApp, menuHtml } from './vistas/marco.js';

const raiz = document.getElementById('raiz');
let marcoPuesto = false;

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

    if (ruta.nombre === 'ahorro' && ruta.id === PROYECTO_ACTUAL.id) {
        titulo(`Ahorro ${PROYECTO_ACTUAL.nombre}`);
        contenido.innerHTML = vistaAhorro();
    } else {
        titulo('Inicio');
        contenido.innerHTML = vistaInicio();
    }
    document.getElementById('historial-lista').innerHTML = historialHtml();
    fijarAnchos();
}

function render() {
    if (sesion.cargando) { raiz.innerHTML = cargandoHtml; return; }

    if (!sesion.usuario) {
        ahorros.detener();
        marcoPuesto = false;
        const registro = rutaActual().nombre === 'registro';
        titulo(registro ? 'Crear cuenta' : 'Iniciar sesión');
        raiz.innerHTML = registro ? vistaRegistro() : vistaLogin();
        return;
    }

    if (!sesion.integrante) {
        ahorros.detener();
        marcoPuesto = false;
        titulo('Un último paso');
        raiz.innerHTML = vistaPerfil();
        return;
    }

    if (!marcoPuesto) {
        raiz.innerHTML = marcoApp();
        marcoPuesto = true;
        ahorros.iniciar(pintar, () => aviso('No se pudieron leer los datos. Revisa tu conexión o tus permisos.', 'error'));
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
    formulario.reset();
    mostrarError(formulario, '');
    formulario.elements.id.value = id;
    formulario.elements.monto.value = aporte ? aporte.monto : '';
    document.getElementById('m-aporte-titulo').textContent = aporte ? 'Editar aporte' : 'Registrar aporte';
    cerrarModal('m-historial');
    abrirModal('m-aporte');
});

alEnviar('aporte', (f) => {
    const monto = parseFloat(f.elements.monto.value);
    const id = f.elements.id.value;
    return ejecutar(f, async () => {
        if (!(monto > 0)) throw new Error('Ingresa un monto mayor que cero.');
        if (id) await ahorros.editarAporte(id, monto);
        else await ahorros.crearAporte(sesion.integrante, monto);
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

/* ---------- Meta ---------- */

alHacerClic('abrir-meta', () => {
    const formulario = document.querySelector('#m-meta form');
    mostrarError(formulario, '');
    formulario.elements.valor.value = ahorros.estado.meta;
    abrirModal('m-meta');
});

alEnviar('meta', (f) => {
    const valor = parseFloat(f.elements.valor.value);
    return ejecutar(f, async () => {
        if (!(valor > 0)) throw new Error('Ingresa una meta válida.');
        await ahorros.guardarMeta(valor);
        cerrarModal('m-meta');
        aviso('Meta actualizada.');
    }, (e) => (e.code ? 'No se pudo guardar la meta.' : e.message));
});

iniciarEventos();
render();

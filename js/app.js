// Arranque: decide qué pantalla mostrar según la sesión y conecta los eventos.

import './firebase.js';
import { INTEGRANTES, META_BRAZIL_POR_DEFECTO, NOMBRE_APP } from './constantes.js';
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

    if (ruta.nombre === 'ahorro') {
        titulo(`Ahorro ${ahorros.proyectoPorId(ruta.id)?.nombre ?? ''}`.trim());
        contenido.innerHTML = vistaAhorro(ruta.id);
        document.getElementById('historial-lista').innerHTML = historialHtml(ruta.id);
    } else {
        titulo('Inicio');
        contenido.innerHTML = vistaInicio();
    }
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

iniciarEventos();
render();

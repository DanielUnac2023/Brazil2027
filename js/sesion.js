// Sesión con correo y contraseña (Firebase Authentication) y reclamo del integrante.

import { auth, db } from './firebase.js';

export const sesion = {
    cargando: true,
    usuario: null,
    integrante: null,
    tomados: [],
    errorPerfil: '',
};

const oyentes = [];
let registrando = false;

export const alCambiarSesion = (fn) => oyentes.push(fn);
const emitir = () => oyentes.forEach((fn) => fn());

const MENSAJES = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'Correo o contraseña incorrectos.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
    'auth/operation-not-allowed': 'El acceso por correo no está activado en Firebase.',
    'app/integrante-tomado': 'Ese integrante ya tiene una cuenta.',
    'app/datos-incompletos': 'Completa todos los campos.',
};

export function mensajeDe(error) {
    if (MENSAJES[error?.code]) return MENSAJES[error.code];
    if (String(error?.code || error?.message).toUpperCase().includes('PERMISSION_DENIED')) {
        return 'Código de familia incorrecto, o ese integrante ya tiene una cuenta.';
    }
    return 'Ocurrió un error. Inténtalo de nuevo.';
}

async function cargarPerfil(usuario) {
    sesion.usuario = usuario;
    sesion.integrante = null;
    sesion.tomados = [];
    if (usuario) {
        try {
            const perfil = await db.ref('miembros/' + usuario.uid).once('value');
            sesion.integrante = perfil.val()?.integrante ?? null;
            if (!sesion.integrante) {
                const tomados = await db.ref('integrantes').once('value');
                sesion.tomados = Object.keys(tomados.val() || {});
            }
        } catch (error) {
            sesion.integrante = null;
        }
    }
    sesion.cargando = false;
    emitir();
}

auth.onAuthStateChanged((usuario) => {
    if (!registrando) cargarPerfil(usuario);
});

export function iniciarSesion(correo, clave) {
    return auth.signInWithEmailAndPassword(correo, clave);
}

export function cerrarSesion() {
    return auth.signOut();
}

export async function reenviarClave(correo) {
    await auth.sendPasswordResetEmail(correo);
}

async function reclamar(integrante, codigo) {
    const usuario = auth.currentUser;
    if (!integrante || !codigo) throw Object.assign(new Error('incompleto'), { code: 'app/datos-incompletos' });

    const actual = (await db.ref('integrantes/' + integrante).once('value')).val();
    if (actual && actual !== usuario.uid) throw Object.assign(new Error('tomado'), { code: 'app/integrante-tomado' });

    // Una sola escritura atómica: o se guardan las dos cosas o ninguna.
    await db.ref().update({
        ['miembros/' + usuario.uid]: { integrante, email: usuario.email, codigo },
        ['integrantes/' + integrante]: usuario.uid,
    });
}

// Crea la cuenta y, en el mismo paso, reclama el integrante. Si el reclamo falla, la cuenta queda creada
// y la persona pasa a la pantalla "Un último paso" con el motivo.
export async function registrar({ correo, clave, integrante, codigo }) {
    registrando = true;
    try {
        await auth.createUserWithEmailAndPassword(correo, clave);
    } catch (error) {
        registrando = false;
        throw error;
    }
    sesion.errorPerfil = '';
    try {
        await reclamar(integrante, codigo);
    } catch (error) {
        sesion.errorPerfil = mensajeDe(error);
    }
    registrando = false;
    await cargarPerfil(auth.currentUser);
}

export async function completarPerfil({ integrante, codigo }) {
    sesion.errorPerfil = '';
    await reclamar(integrante, codigo);
    await cargarPerfil(auth.currentUser);
}

// Rutas por hash: #/inicio, #/ahorros/:id, #/login, #/registro.

export function rutaActual() {
    const [nombre = '', id = ''] = location.hash.replace(/^#\/?/, '').split('/');
    if (nombre === 'ahorros' && id) return { nombre: 'ahorro', id };
    if (nombre === 'registro') return { nombre: 'registro' };
    return { nombre: 'inicio' };
}

export function irA(hash) {
    if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = hash;
}

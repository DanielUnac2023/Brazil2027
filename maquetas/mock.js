// Solo para las maquetas: arma el menú y abre/cierra modales. La app real tendrá su propio JS en js/.
(function () {
    const activo = document.body.dataset.activo || '';
    const item = (id, href, icono, texto, extra = '') =>
        `<a class="ux-menu-item ${activo === id ? 'activo' : ''}" href="${href}"><i class="fa-solid ${icono}"></i>${texto}${extra}</a>`;

    const shell = `
    <header class="ux-topbar">
        <button class="ux-btn ux-btn-borde ux-btn-icono" data-menu aria-label="Abrir menú"><i class="fa-solid fa-bars"></i></button>
        <span class="ux-marca"><i class="fa-solid fa-people-roof"></i>Family-Pro</span>
    </header>
    <div class="ux-velo" data-velo></div>
    <aside class="ux-sidebar" id="menu">
        <div class="ux-marca"><i class="fa-solid fa-people-roof"></i>Family-Pro</div>
        <nav class="ux-menu">
            ${item('inicio', 'inicio.html', 'fa-house', 'Inicio')}
            <div class="ux-menu-titulo">Ahorros</div>
            ${item('ahorro', 'ahorro.html', 'fa-piggy-bank', 'Brazil 2027')}
            ${item('ahorro2', 'ahorro.html', 'fa-house-chimney', 'Casa propia')}
            <button class="ux-menu-item" data-abrir="m-proyecto"><i class="fa-solid fa-plus"></i>Nuevo proyecto</button>
            <div class="ux-menu-titulo">Pendientes</div>
            ${item('pendientes', 'pendientes.html', 'fa-list-check', 'Activos', '<span class="ux-contador alerta">5</span>')}
            ${item('historial', 'historial.html', 'fa-clock-rotate-left', 'Completados', '<span class="ux-contador">2</span>')}
            <button class="ux-menu-item" data-abrir="m-categorias"><i class="fa-solid fa-tags"></i>Categorías</button>
        </nav>
        <div class="ux-usuario">
            <div class="ux-avatar">D</div>
            <div class="ux-usuario-datos"><strong>Daniel</strong><span>daniel@correo.com</span></div>
            <a class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" href="login.html" title="Cerrar sesión"><i class="fa-solid fa-right-from-bracket"></i></a>
        </div>
    </aside>`;

    const cat = (nombre, usos) => `
        <div class="ux-lista-item">
            <div><span class="ux-fuerte">${nombre}</span><span class="ux-secundario">${usos}</span></div>
            <div class="ux-lista-der">
                <button class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" title="Renombrar"><i class="fa-solid fa-pen"></i></button>
                <button class="ux-btn ux-btn-peligro-borde ux-btn-sm ux-btn-icono" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>`;

    const modales = `
    <dialog class="ux-modal" id="m-proyecto"><form method="dialog">
        <div class="ux-modal-cab"><h2>Nuevo proyecto de ahorro</h2><button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="ux-modal-cuerpo"><div class="ux-form">
            <div class="ux-campo"><label for="p-nombre">Nombre</label><input class="ux-input" id="p-nombre" placeholder="Ej: Casa propia"></div>
            <div class="ux-campo"><label>¿Cómo se reparte la meta?</label>
                <div class="ux-opciones">
                    <label><input type="radio" name="modo" checked><i class="fa-solid fa-user"></i>Cada uno su meta</label>
                    <label><input type="radio" name="modo"><i class="fa-solid fa-users"></i>Total compartido</label>
                </div></div>
            <div class="ux-campo"><label for="p-meta">Meta por persona ($)</label><input class="ux-input" id="p-meta" type="number" placeholder="6000000"><span class="ux-ayuda">Meta global: 4 integrantes × esta cifra.</span></div>
            <div class="ux-campo"><label>Porcentaje de cada uno <span class="ux-opcional">(solo en total compartido, debe sumar 100)</span></label>
                <div class="ux-form ux-form-2">
                    <div class="ux-campo"><label>Daniel (%)</label><input class="ux-input" type="number" value="25"></div>
                    <div class="ux-campo"><label>Santiago (%)</label><input class="ux-input" type="number" value="25"></div>
                    <div class="ux-campo"><label>Jaime (%)</label><input class="ux-input" type="number" value="25"></div>
                    <div class="ux-campo"><label>Adry (%)</label><input class="ux-input" type="number" value="25"></div>
                </div></div>
        </div></div>
        <div class="ux-modal-pie"><button type="button" class="ux-btn ux-btn-borde" data-cerrar>Cancelar</button><button class="ux-btn"><i class="fa-solid fa-floppy-disk"></i>Crear proyecto</button></div>
    </form></dialog>

    <dialog class="ux-modal" id="m-categorias"><div class="ux-modal-flex">
        <div class="ux-modal-cab"><h2>Categorías</h2><button type="button" class="ux-btn ux-btn-borde ux-btn-sm ux-btn-icono" data-cerrar aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="ux-modal-cuerpo">
            <div class="ux-aviso"><i class="fa-solid fa-circle-info"></i><div><strong>Una categoría en uso no se puede eliminar</strong><span>Pasa sus pendientes a otra categoría y luego elimínala.</span></div></div>
            <div class="ux-lista">${cat('Hogar', '1 pendiente')}${cat('Carro', '2 pendientes')}${cat('Campamento', '1 pendiente')}${cat('Viaje', '2 pendientes')}${cat('Música', '1 pendiente')}</div>
            <div class="ux-campo ux-mt"><label for="c-nueva">Nueva categoría</label>
                <div class="ux-fila"><input class="ux-input" id="c-nueva" placeholder="Ej: Salud"><button class="ux-btn"><i class="fa-solid fa-plus"></i>Agregar</button></div></div>
        </div>
    </div></dialog>`;

    const main = document.querySelector('main.ux-main');
    if (main) main.insertAdjacentHTML('beforebegin', shell);
    document.body.insertAdjacentHTML('beforeend', modales);

    // Para revisar un modal por enlace: pendientes.html#m-pendiente
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.showModal?.();

    const menu = document.getElementById('menu');
    const velo = document.querySelector('[data-velo]');
    const alternar = (abrir) => { if (!menu) return; menu.classList.toggle('abierto', abrir); velo.classList.toggle('visible', abrir); };
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-menu]')) alternar(true);
        else if (e.target.closest('[data-velo]')) alternar(false);

        const abrir = e.target.closest('[data-abrir]');
        if (abrir) { alternar(false); document.getElementById(abrir.dataset.abrir)?.showModal(); }
        const cerrar = e.target.closest('[data-cerrar]');
        if (cerrar) cerrar.closest('dialog').close();
        if (e.target.matches('dialog')) e.target.close();

        const vista = e.target.closest('[data-vista]');
        if (vista) {
            document.querySelectorAll('[data-vista]').forEach(b => b.classList.toggle('activo', b === vista));
            document.getElementById('vista-tabla').hidden = vista.dataset.vista !== 'tabla';
            document.getElementById('vista-tarjetas').hidden = vista.dataset.vista !== 'tarjetas';
        }
    });
})();

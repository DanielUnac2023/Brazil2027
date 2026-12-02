// Fuente única de valores permitidos. database.rules.json debe repetir las mismas listas.

export const INTEGRANTES = ['Daniel', 'Santiago', 'Jaime', 'Adry'];

// Proyecto que nace de los datos históricos de Brazil 2027 al migrar.
export const PROYECTO_ORIGEN = { id: 'brazil', nombre: 'Brazil 2027', icono: 'fa-plane' };
export const META_BRAZIL_POR_DEFECTO = 6000000;

export const ICONOS_PROYECTO = [
    { clase: 'fa-piggy-bank', nombre: 'Ahorro' },
    { clase: 'fa-plane', nombre: 'Viaje' },
    { clase: 'fa-car', nombre: 'Carro' },
    { clase: 'fa-house', nombre: 'Hogar' },
    { clase: 'fa-tent', nombre: 'Campamento' },
    { clase: 'fa-music', nombre: 'Música' },
    { clase: 'fa-graduation-cap', nombre: 'Estudio' },
    { clase: 'fa-gift', nombre: 'Regalo' },
];

// Categorías con las que arranca la familia; después se editan desde la app.
export const CATEGORIAS_INICIALES = [
    { id: 'hogar', nombre: 'Hogar' },
    { id: 'carro', nombre: 'Carro' },
    { id: 'campamento', nombre: 'Campamento' },
    { id: 'viaje', nombre: 'Viaje' },
    { id: 'musica', nombre: 'Música' },
];

export const NOMBRE_APP = 'Family-Pro';

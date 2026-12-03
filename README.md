# Family-Pro

Aplicación de la familia para llevar los ahorros por proyecto y los pendientes. Es un sitio
estático (HTML, CSS y JavaScript sin compilar) con Firebase Authentication y Firebase Realtime Database.

## Estructura

| Carpeta o archivo | Contenido |
|---|---|
| `index.html` | Marco de la página y carga de Firebase |
| `css/` | `variables.css` (paleta), `fuentes.css`, `base.css` (estructura) y `componentes.css` (clases `ux-`) |
| `js/` | Módulos: sesión, rutas, datos de ahorros, interfaz compartida y `vistas/` |
| `vendor/` | Inter y Font Awesome 6 (solo solid), servidos desde el propio sitio |
| `database.rules.json` | Reglas de la base de datos para pegar en Firebase |
| `maquetas/` | Maquetas de diseño aprobadas; no se publican |
| `pruebas/` | Pruebas de las reglas con el emulador de Firebase |

Reglas de estilo: ningún color escrito en las vistas (solo variables), clases propias con prefijo `ux-`,
confirmaciones con el modal de la app y todo texto de usuarios pasado por `escapar()`.

## Ver la app en el computador

```
python -m http.server 8080
```

Abrir `http://127.0.0.1:8080/index.html`. Los módulos JavaScript no funcionan abriendo el archivo con doble clic.

Para probar sin tocar los datos reales, iniciar los emuladores (`npm run emuladores` dentro de `pruebas/`) y
abrir `http://127.0.0.1:8080/index.html?emulador`. Ese modo solo funciona en `localhost`.

## Acceso de la familia

1. En la consola de Firebase, activar Authentication, método Correo electrónico/contraseña.
2. Pegar el contenido de `database.rules.json` en Realtime Database, pestaña Reglas, y publicar.
3. **Después** crear en Realtime Database el nodo `seguridad/codigo_familia` con el código que se les dará a
   los integrantes. Las reglas impiden leerlo desde la app. Si se crea antes de publicar las reglas, queda
   legible por cualquiera.
4. Cada integrante entra a la app, elige Crear cuenta, escribe su correo, contraseña, su nombre y el código.

Cada integrante solo puede registrarse una vez, y sin el código correcto la cuenta no puede leer ni escribir
datos de la familia. Para cambiar el código, editar el nodo en la consola.

## Pruebas

```
cd pruebas
npm install
npm test
```

Necesita Node y Java. Prueba el registro con código, que nadie suplante a otro integrante, que cada uno solo
cree, edite y borre sus propios aportes, que solo el creador edite un proyecto, que el reparto sume 100 y la
migración, además de las categorías y los pendientes. Debe terminar con 70 bien y 0 con falla.

## Inicio

Se adapta al ancho. Desde 992 px (PC, con menú lateral) son tarjetas: una por proyecto de ahorro con su monto,
barra y lo que falta, y una de pendientes con vencidos y próximos; arriba están los botones para crear un
pendiente o un proyecto. Por debajo de 992 px (celular y tableta) son dos pestañas, Ahorros y Pendientes, que
también se deslizan con el dedo: Ahorros muestra una fila por proyecto con su ícono, nombre y porcentaje, todas
en una misma tarjeta, y Pendientes el resumen y los 5 más urgentes, cada panel con su botón de crear.

En celular los modales ocupan la pantalla visible (altura `100%` de un elemento fijo, no `100vh`), para que
Guardar no quede tapado por la barra del navegador.

## Proyectos de ahorro

Cada proyecto (`proyectos/{id}`) tiene un modo:

- **Cada uno su meta**: cada integrante ahorra la meta indicada; la meta global es esa cifra por cuatro.
- **Total compartido**: la meta es de toda la familia y cada integrante tiene un porcentaje (suma 100). Su cuota
  es `meta × porcentaje`.

Quien crea el proyecto decide el modo y el reparto, y es el único que lo edita o lo archiva. Un proyecto
archivado conserva su historial pero no admite aportes nuevos. Cada integrante aporta solo a su nombre y solo
edita o elimina sus propios aportes. Los proyectos no se borran.

### Migración de Brazil 2027 (una sola vez)

Los aportes anteriores no tienen `proyecto_id`. Al entrar, la app muestra "Actualizar datos". Ese asistente:

1. Descarga un respaldo JSON con los aportes y la meta actual.
2. Solo después habilita la actualización, que en una escritura atómica crea el proyecto "Brazil 2027" con la
   meta guardada en `configuracion/valor_meta` y asigna `proyecto_id: brazil` a cada aporte.

No cambia ni borra montos ni fechas. Mientras no se migre no se puede aportar. Después el aviso desaparece.

## Pendientes

Lo que la familia tiene por hacer. Cada pendiente guarda descripción, justificación, categoría, prioridad
(alta, media o baja), responsable, fecha límite opcional y quién lo registró.

- **Activos**: tabla o tarjetas en pantallas anchas (la elección se recuerda en el navegador); en celular siempre
  es una lista compacta, con los filtros plegados detrás del botón "Filtros y orden". Tocar una fila abre el
  pendiente para editarlo y desde ahí se elimina. Con búsqueda, filtros por categoría,
  prioridad y responsable, y orden por vencimiento, categoría, prioridad o más recientes. Vencido se marca en
  rojo; hoy o dentro de los próximos 3 días, en ámbar.
- **Completados**: historial con quién lo completó y cuándo. Cualquiera puede reabrirlo; al reabrirlo se borra
  quién lo había completado.
- **Quién puede qué**: cualquier integrante edita, completa o reabre un pendiente. Solo quien lo registró lo
  elimina.
- **Categorías** (`categorias/{id}`): arrancan Hogar, Carro, Campamento, Viaje y Música, que la app crea sola la
  primera vez que alguien entra. Se agregan, renombran y eliminan desde el botón Categorías. No se elimina una
  categoría que tenga pendientes (activos o completados) ni la última que quede. Esa comprobación la hace la
  app, porque las reglas de Firebase no pueden contar usos.

## Publicación

Subir `index.html`, `css/`, `js/` y `vendor/`. No subir `maquetas/` ni `pruebas/`.

Para publicar los proyectos de ahorro, en este orden:

1. Publicar la app (`git push`).
2. Pegar `database.rules.json` en Firebase. Con las reglas anteriores no se puede crear `proyectos`.
3. Entrar a la app con una cuenta y ejecutar "Actualizar datos" (descarga el respaldo primero).

Entre los pasos 2 y 3 no se puede aportar; dura un minuto.

Para publicar los pendientes: hacer `git push` y pegar de nuevo `database.rules.json` en Firebase. No hay
migración: las categorías iniciales se crean solas al entrar. Hasta pegar las reglas, la pantalla Pendientes
mostrará un aviso de que no se pudieron leer los datos.

## Si algo no funciona

- **La página se queda en Cargando**: abrirla desde un servidor (`python -m http.server`), no con doble clic.
- **Correo o contraseña incorrectos**: usar Olvidé mi contraseña; llega un correo para cambiarla.
- **Código de familia incorrecto, o ese integrante ya tiene una cuenta**: confirmar el código con quien
  administra la app. Si el integrante ya está tomado por otra cuenta, hay que borrar su nodo en
  `integrantes/` desde la consola.
- **El acceso por correo no está activado**: activarlo en Authentication, paso 1 de Acceso de la familia.

## Historial de versiones

- 2026-12-01: base nueva con inicio de sesión, menú lateral y ahorros de Brazil 2027 en modales.
- 2026-12-01: proyectos de ahorro (por persona o total compartido), archivar, migración de Brazil 2027 con
  respaldo y reglas cerradas a los integrantes.
- 2026-12-02: pendientes de la familia con categorías editables, filtros, vista de tabla o tarjetas e historial
  de completados.
- 2026-12-02: Home con paneles deslizables de Ahorros y Pendientes, listas compactas en celular y filtros plegables.
- 2026-12-02: en PC el Home vuelve a ser de tarjetas; los modales en celular ya no tapan el botón Guardar.

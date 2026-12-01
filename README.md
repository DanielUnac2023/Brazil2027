# Family-Pro

Aplicación de la familia para llevar los ahorros por proyecto y, próximamente, los pendientes. Es un sitio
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

Necesita Node y Java. Prueba el registro con código, que nadie suplante a otro integrante y que
`ahorros` y `configuracion` sigan funcionando. Debe terminar con 22 bien y 0 con falla.

## Publicación

Subir `index.html`, `css/`, `js/` y `vendor/`. No subir `maquetas/` ni `pruebas/`.

## Si algo no funciona

- **La página se queda en Cargando**: abrirla desde un servidor (`python -m http.server`), no con doble clic.
- **Correo o contraseña incorrectos**: usar Olvidé mi contraseña; llega un correo para cambiarla.
- **Código de familia incorrecto, o ese integrante ya tiene una cuenta**: confirmar el código con quien
  administra la app. Si el integrante ya está tomado por otra cuenta, hay que borrar su nodo en
  `integrantes/` desde la consola.
- **El acceso por correo no está activado**: activarlo en Authentication, paso 1 de Acceso de la familia.

## Historial de versiones

- 2026-12-01: base nueva con inicio de sesión, menú lateral y ahorros de Brazil 2027 en modales.

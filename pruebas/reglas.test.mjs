import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { ref, get, set, update } from 'firebase/database';

const CODIGO = 'codigo-de-prueba';
let ok = 0, mal = 0;
const caso = async (nombre, fn) => { try { await fn(); ok++; console.log('OK   ', nombre); } catch (e) { mal++; console.log('FALLA', nombre, '->', String(e.message).split('\n')[0]); } };

const env = await initializeTestEnvironment({
  projectId: 'demo-reglas',
  database: { host: '127.0.0.1', port: 9000, rules: readFileSync(process.env.REGLAS || '../database.rules.json', 'utf8') },
});

const reiniciar = async (conCodigo = true) => {
  await env.clearDatabase();
  if (conCodigo) await env.withSecurityRulesDisabled(async (c) => set(ref(c.database(), 'seguridad/codigo_familia'), CODIGO));
};
const db = (uid, email) => (uid ? env.authenticatedContext(uid, { email }) : env.unauthenticatedContext()).database();
const reclamar = (d, uid, email, nombre, codigo) =>
  update(ref(d), { ['miembros/' + uid]: { integrante: nombre, email, codigo }, ['integrantes/' + nombre]: uid });

await reiniciar();
await caso('sin sesión no lee integrantes', () => assertFails(get(ref(db(), 'integrantes'))));
await caso('sin sesión no lee miembros', () => assertFails(get(ref(db(), 'miembros/u1'))));
await caso('sin sesión no puede reclamar', () => assertFails(reclamar(db(), 'u1', 'a@x.test', 'Daniel', CODIGO)));
await caso('sin sesión no lee ahorros, proyectos ni configuración', async () => {
  await assertFails(get(ref(db(), 'ahorros')));
  await assertFails(get(ref(db(), 'proyectos')));
  await assertFails(get(ref(db(), 'configuracion')));
});
await caso('sin sesión no escribe ahorros', () => assertFails(set(ref(db(), 'ahorros/a1'), { nombre: 'Daniel', monto: 1, created_at: 1, proyecto_id: 'p' })));
await caso('con sesión pero sin perfil de integrante no lee ahorros', () => assertFails(get(ref(db('u9', 'z@x.test'), 'ahorros'))));
await caso('con sesión no lee el código de familia', () => assertFails(get(ref(db('u1', 'a@x.test'), 'seguridad/codigo_familia'))));
await caso('con sesión no escribe el código de familia', () => assertFails(set(ref(db('u1', 'a@x.test'), 'seguridad/codigo_familia'), 'otro')));

await caso('registro correcto (código bueno, integrante libre)', () => assertSucceeds(reclamar(db('u1', 'a@x.test'), 'u1', 'a@x.test', 'Daniel', CODIGO)));
await caso('el dueño lee su perfil', async () => {
  const s = await assertSucceeds(get(ref(db('u1', 'a@x.test'), 'miembros/u1')));
  if (s.val().integrante !== 'Daniel') throw new Error('perfil distinto');
});
await caso('otro usuario no lee el perfil ajeno', () => assertFails(get(ref(db('u2', 'b@x.test'), 'miembros/u1'))));
await caso('con sesión se lee integrantes (para marcar los tomados)', () => assertSucceeds(get(ref(db('u2', 'b@x.test'), 'integrantes'))));
await caso('no se puede sobrescribir el propio perfil', () => assertFails(reclamar(db('u1', 'a@x.test'), 'u1', 'a@x.test', 'Jaime', CODIGO)));
await caso('integrante ya tomado se rechaza', () => assertFails(reclamar(db('u2', 'b@x.test'), 'u2', 'b@x.test', 'Daniel', CODIGO)));
await caso('suplantar: perfil dice Daniel y integrantes/Daniel es de u1', () =>
  assertFails(set(ref(db('u2', 'b@x.test'), 'miembros/u2'), { integrante: 'Daniel', email: 'b@x.test', codigo: CODIGO })));
await caso('perfil sin reclamar en integrantes se rechaza', () =>
  assertFails(set(ref(db('u2', 'b@x.test'), 'miembros/u2'), { integrante: 'Jaime', email: 'b@x.test', codigo: CODIGO })));
await caso('código equivocado se rechaza', () => assertFails(reclamar(db('u2', 'b@x.test'), 'u2', 'b@x.test', 'Jaime', 'malo')));
await caso('correo distinto al de la cuenta se rechaza', () => assertFails(reclamar(db('u2', 'b@x.test'), 'u2', 'otro@x.test', 'Jaime', CODIGO)));
await caso('nombre fuera de la lista se rechaza', () => assertFails(reclamar(db('u2', 'b@x.test'), 'u2', 'b@x.test', 'Pedro', CODIGO)));
await caso('campos extra en el perfil se rechazan', () =>
  assertFails(update(ref(db('u2', 'b@x.test')), { 'miembros/u2': { integrante: 'Jaime', email: 'b@x.test', codigo: CODIGO, admin: true }, 'integrantes/Jaime': 'u2' })));
await caso('no se puede reclamar a nombre de otro uid', () => assertFails(reclamar(db('u2', 'b@x.test'), 'u3', 'b@x.test', 'Jaime', CODIGO)));
await caso('registro correcto de un segundo integrante', () => assertSucceeds(reclamar(db('u2', 'b@x.test'), 'u2', 'b@x.test', 'Jaime', CODIGO)));

/* ---------- Proyectos, aportes y migración (u1 = Daniel, u2 = Jaime, ya registrados) ---------- */
const dan = db('u1', 'a@x.test');
const jai = db('u2', 'b@x.test');
const proy = (extra = {}) => ({ nombre: 'Viaje', modo: 'por_persona', meta: 1000, estado: 'activo', creado_por: 'Daniel', created_at: 1, ...extra });
const reparto = (d, s, j, a) => ({ Daniel: d, Santiago: s, Jaime: j, Adry: a });
const aporte = (extra = {}) => ({ nombre: 'Daniel', monto: 100, created_at: 1, proyecto_id: 'p1', ...extra });

await caso('un integrante lee configuración, proyectos y ahorros', async () => {
  await assertSucceeds(get(ref(dan, 'configuracion')));
  await assertSucceeds(get(ref(dan, 'proyectos')));
  await assertSucceeds(get(ref(dan, 'ahorros')));
});
await caso('nadie escribe configuración', () => assertFails(set(ref(dan, 'configuracion/valor_meta'), 5)));

await caso('crea proyecto por persona', () => assertSucceeds(set(ref(dan, 'proyectos/p1'), proy({ icono: 'fa-plane' }))));
await caso('crea proyecto compartido con reparto 100', () => assertSucceeds(set(ref(dan, 'proyectos/p2'), proy({ modo: 'total_compartido', reparto: reparto(25, 25, 25, 25) }))));
await caso('reparto que no suma 100 se rechaza', () => assertFails(set(ref(dan, 'proyectos/p3'), proy({ modo: 'total_compartido', reparto: reparto(25, 25, 25, 20) }))));
await caso('compartido sin reparto se rechaza', () => assertFails(set(ref(dan, 'proyectos/p3'), proy({ modo: 'total_compartido' }))));
await caso('reparto con porcentaje negativo se rechaza', () => assertFails(set(ref(dan, 'proyectos/p3'), proy({ modo: 'total_compartido', reparto: reparto(110, -10, 0, 0) }))));
await caso('no se crea proyecto a nombre de otro', () => assertFails(set(ref(jai, 'proyectos/p3'), proy({ creado_por: 'Daniel' }))));
await caso('modo inválido, meta cero, nombre vacío y campo extra se rechazan', async () => {
  await assertFails(set(ref(dan, 'proyectos/p3'), proy({ modo: 'otro' })));
  await assertFails(set(ref(dan, 'proyectos/p3'), proy({ meta: 0 })));
  await assertFails(set(ref(dan, 'proyectos/p3'), proy({ nombre: '' })));
  await assertFails(set(ref(dan, 'proyectos/p3'), proy({ admin: true })));
});
await caso('quien no creó el proyecto no lo edita', () => assertFails(update(ref(jai, 'proyectos/p1'), { meta: 5 })));
await caso('el creador edita su proyecto', () => assertSucceeds(update(ref(dan, 'proyectos/p1'), { meta: 2000 })));
await caso('no se cambia el creador del proyecto', () => assertFails(update(ref(dan, 'proyectos/p1'), { creado_por: 'Jaime' })));
await caso('no se borra un proyecto', () => assertFails(set(ref(dan, 'proyectos/p2'), null)));

await caso('aporta a su nombre en proyecto activo', () => assertSucceeds(set(ref(dan, 'ahorros/a1'), aporte())));
await caso('no aporta a nombre de otro', () => assertFails(set(ref(dan, 'ahorros/a2'), aporte({ nombre: 'Jaime' }))));
await caso('aporte sin proyecto se rechaza', () => assertFails(set(ref(dan, 'ahorros/a2'), aporte({ proyecto_id: null }))));
await caso('aporte a proyecto inexistente se rechaza', () => assertFails(set(ref(dan, 'ahorros/a2'), aporte({ proyecto_id: 'no-existe' }))));
await caso('monto cero o negativo se rechaza', async () => {
  await assertFails(set(ref(dan, 'ahorros/a2'), aporte({ monto: 0 })));
  await assertFails(set(ref(dan, 'ahorros/a2'), aporte({ monto: -5 })));
});
await caso('otro integrante no edita ni borra el aporte ajeno', async () => {
  await assertFails(update(ref(jai, 'ahorros/a1'), { monto: 1 }));
  await assertFails(set(ref(jai, 'ahorros/a1'), null));
});
await caso('el dueño edita el monto de su aporte', () => assertSucceeds(update(ref(dan, 'ahorros/a1'), { monto: 150 })));
await caso('el dueño no cambia el nombre, ni el proyecto de su aporte', async () => {
  await assertFails(update(ref(dan, 'ahorros/a1'), { nombre: 'Jaime' }));
  await assertFails(update(ref(dan, 'ahorros/a1'), { proyecto_id: 'p2' }));
});
await caso('el dueño elimina su aporte', () => assertSucceeds(set(ref(dan, 'ahorros/a1'), null)));
await caso('el creador archiva el proyecto y ya no se aporta a él', async () => {
  await assertSucceeds(update(ref(dan, 'proyectos/p2'), { estado: 'archivado' }));
  await assertFails(set(ref(dan, 'ahorros/a3'), aporte({ proyecto_id: 'p2' })));
});

await caso('migración: cualquier integrante etiqueta aportes sin proyecto y crea el proyecto en un solo paso', async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await update(ref(c.database()), {
      'ahorros/v1': { nombre: 'Daniel', monto: 500, created_at: 5 },
      'ahorros/v2': { nombre: 'Adry', monto: 700, created_at: 6 },
    });
  });
  await assertSucceeds(update(ref(jai), {
    'proyectos/brazil': proy({ nombre: 'Brazil 2027', creado_por: 'Jaime', meta: 6000000 }),
    'ahorros/v1/proyecto_id': 'brazil',
    'ahorros/v2/proyecto_id': 'brazil',
  }));
});
await caso('migración: no se puede cambiar el monto ajeno aunque se agregue proyecto_id', async () => {
  await env.withSecurityRulesDisabled(async (c) => set(ref(c.database(), 'ahorros/v3'), { nombre: 'Adry', monto: 10, created_at: 7 }));
  await assertFails(update(ref(jai, 'ahorros/v3'), { proyecto_id: 'brazil', monto: 99999 }));
});
await caso('migración: un aporte ya etiquetado no se reasigna a otro proyecto', () => assertFails(update(ref(jai, 'ahorros/v2'), { proyecto_id: 'p1' })));

/* ---------- Categorías y pendientes (u1 = Daniel, u2 = Jaime) ---------- */
const pend = (extra = {}) => ({
  descripcion: 'Pintar el carro', justificacion: 'Para venderlo', categoria_id: 'carro', prioridad: 'alta',
  responsable: 'Adry', registrado_por: 'Daniel', estado: 'pendiente', created_at: 1, updated_at: 1, ...extra,
});

await caso('sin sesión no lee categorías ni pendientes', async () => {
  await assertFails(get(ref(db(), 'categorias')));
  await assertFails(get(ref(db(), 'pendientes')));
});
await caso('un integrante crea y lee categorías', async () => {
  await assertSucceeds(set(ref(dan, 'categorias/carro'), { nombre: 'Carro', created_at: 1 }));
  await assertSucceeds(get(ref(jai, 'categorias')));
});
await caso('categoría con nombre vacío, largo o campo extra se rechaza', async () => {
  await assertFails(set(ref(dan, 'categorias/x'), { nombre: '', created_at: 1 }));
  await assertFails(set(ref(dan, 'categorias/x'), { nombre: 'a'.repeat(41), created_at: 1 }));
  await assertFails(set(ref(dan, 'categorias/x'), { nombre: 'Ok', created_at: 1, admin: true }));
});
await caso('un integrante renombra y elimina una categoría', async () => {
  await assertSucceeds(set(ref(jai, 'categorias/temp'), { nombre: 'Temp', created_at: 1 }));
  await assertSucceeds(update(ref(dan, 'categorias/temp'), { nombre: 'Temporal' }));
  await assertSucceeds(set(ref(jai, 'categorias/temp'), null));
});

await caso('registra un pendiente completo', () => assertSucceeds(set(ref(dan, 'pendientes/t1'), pend({ fecha_limite: '2026-12-31' }))));
await caso('pendiente sin fecha límite es válido', () => assertSucceeds(set(ref(dan, 'pendientes/t2'), pend())));
await caso('no se registra a nombre de otro', () => assertFails(set(ref(jai, 'pendientes/t3'), pend({ registrado_por: 'Daniel' }))));
await caso('categoría inexistente se rechaza', () => assertFails(set(ref(dan, 'pendientes/t3'), pend({ categoria_id: 'nada' }))));
await caso('prioridad, responsable y estado inválidos se rechazan', async () => {
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ prioridad: 'urgente' })));
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ responsable: 'Pedro' })));
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ estado: 'otro' })));
});
await caso('descripción vacía o muy larga y justificación vacía se rechazan', async () => {
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ descripcion: '' })));
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ descripcion: 'a'.repeat(201) })));
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ justificacion: '' })));
});
await caso('fecha límite con formato inválido o campo extra se rechaza', async () => {
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ fecha_limite: '31/12/2026' })));
  await assertFails(set(ref(dan, 'pendientes/t3'), pend({ admin: true })));
});
await caso('pendiente nuevo no puede nacer con datos de completado', () =>
  assertFails(set(ref(dan, 'pendientes/t3'), pend({ completado_por: 'Daniel', completado_at: 5 }))));

await caso('otro integrante edita un pendiente de la familia', () => assertSucceeds(update(ref(jai, 'pendientes/t1'), { responsable: 'Jaime', updated_at: 2 })));
await caso('no se cambia quién lo registró ni cuándo', async () => {
  await assertFails(update(ref(jai, 'pendientes/t1'), { registrado_por: 'Jaime' }));
  await assertFails(update(ref(jai, 'pendientes/t1'), { created_at: 99 }));
});
await caso('completa a su nombre', () => assertSucceeds(update(ref(jai, 'pendientes/t1'), { estado: 'completado', completado_por: 'Jaime', completado_at: 5, updated_at: 3 })));
await caso('completar a nombre de otro se rechaza', () => assertFails(update(ref(jai, 'pendientes/t2'), { estado: 'completado', completado_por: 'Daniel', completado_at: 5 })));
await caso('completar sin dejar quién ni cuándo se rechaza', () => assertFails(update(ref(jai, 'pendientes/t2'), { estado: 'completado' })));
await caso('un completado no cambia su autor al editarlo otro integrante', () => assertFails(update(ref(dan, 'pendientes/t1'), { completado_por: 'Daniel' })));
await caso('reabrir exige quitar quién y cuándo lo completó', async () => {
  await assertFails(update(ref(dan, 'pendientes/t1'), { estado: 'pendiente' }));
  await assertSucceeds(update(ref(dan, 'pendientes/t1'), { estado: 'pendiente', completado_por: null, completado_at: null, updated_at: 4 }));
});
await caso('solo quien lo registró lo elimina', async () => {
  await assertFails(set(ref(jai, 'pendientes/t2'), null));
  await assertSucceeds(set(ref(dan, 'pendientes/t2'), null));
});
await caso('sin sesión no escribe pendientes', () => assertFails(set(ref(db(), 'pendientes/t9'), pend())));

await reiniciar(false);
await caso('sin código configurado nadie puede registrarse', () => assertFails(reclamar(db('u1', 'a@x.test'), 'u1', 'a@x.test', 'Daniel', 'null')));

console.log(`\n${ok} bien, ${mal} con falla`);
await env.cleanup();
process.exit(mal ? 1 : 0);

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
await caso('ahorros sigue abierto (lectura y escritura)', async () => {
  await assertSucceeds(set(ref(db(), 'ahorros/a1'), { nombre: 'Daniel', monto: 1, created_at: 1 }));
  await assertSucceeds(get(ref(db(), 'ahorros')));
});
await caso('configuracion sigue abierta', () => assertSucceeds(set(ref(db(), 'configuracion/valor_meta'), 6000000)));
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

await reiniciar(false);
await caso('sin código configurado nadie puede registrarse', () => assertFails(reclamar(db('u1', 'a@x.test'), 'u1', 'a@x.test', 'Daniel', 'null')));

console.log(`\n${ok} bien, ${mal} con falla`);
await env.cleanup();
process.exit(mal ? 1 : 0);

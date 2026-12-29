import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { AVATAR_INICIAL, TIPO_IDS, hoy, tipoVigente, type Cromo, type Perfil } from '@apextracker/comun';
import { ajustes } from '../src/ajustes.ts';
import { mantieneDemo } from '../demo/datos.ts';
import { crearApp } from '../src/app.ts';
import { abreDeposito } from '../src/archivos.ts';
import { abreBd, type Bd } from '../src/bd.ts';
import { reparte, type Carta } from '../src/correo.ts';

const NOMBRE = 'apextracker_pruebas', url = new URL(ajustes.bdUrl); url.pathname = '/' + NOMBRE;
const carpeta = mkdtempSync(join(tmpdir(), 'apex-')), cartas: Carta[] = [];
let bd: Bd, app: Awaited<ReturnType<typeof crearApp>>, correoRoto = false, n = 0;

before(async () => {
  const admin = new pg.Client(ajustes.bdUrl); await admin.connect();
  await admin.query(`drop database if exists ${NOMBRE} with (force)`); await admin.query(`create database ${NOMBRE}`); await admin.end();
  bd = abreBd(url.href); await bd.migra();
  app = await crearApp(bd, async (c) => { if (correoRoto) throw new Error('sin servidor'); cartas.push(c); }, { ...ajustes, carpeta, limites: false, urlWeb: 'http://web' });
});
after(async () => { await app.close(); await bd.cierra(); rmSync(carpeta, { recursive: true }); });

const dia = (mas: number) => new Date(Date.parse(hoy()) + mas * 864e5).toISOString().slice(0, 10);
async function pide(method: string, ruta: string, token?: string | null, payload?: unknown, estado = method === 'GET' ? 200 : undefined) {
  const r = await app.inject({ method: method as 'GET', url: '/api' + ruta, headers: token ? { authorization: `Bearer ${token}` } : {}, payload: payload as object });
  if (estado) assert.equal(r.statusCode, estado, `${method} ${ruta}: ${r.body}`); else assert.ok(r.statusCode < 300, `${method} ${ruta}: ${r.statusCode} ${r.body}`);
  return r.body ? r.json() : null;
}
async function persona(datos: { deporte?: string; apellidos?: string; club?: string } | null = null) {
  const u = `usr${++n}`, s = await pide('POST', '/cuentas', null, { nombre: 'Per', apellidos: datos?.apellidos ?? 'Sona', usuario: u, correo: `${u}@x.es`, clave: 'secreta-123' });
  if (datos) await pide('POST', '/mi-cromo', s.token, { deporte: datos.deporte ?? 'Tenis', posicion: 'Individual', club: datos.club ?? 'Club', dorsal: '7', nacimiento: '2000-01-01', avatar: AVATAR_INICIAL });
  return { t: s.token as string, id: s.usuario.id as string, u, correo: `${u}@x.es` };
}
const mazo = (t: string, q = '') => pide('GET', '/descubrir' + q, t) as Promise<Cromo[]>;
function formulario(campos: Record<string, string>, archivo: Buffer) {
  const f = '----x', partes = Object.entries(campos).map(([k, v]) => `--${f}\r\ncontent-disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`).join('');
  return { headers: { 'content-type': `multipart/form-data; boundary=${f}` }, payload: Buffer.concat([Buffer.from(partes + `--${f}\r\ncontent-disposition: form-data; name="archivo"; filename="a.bin"\r\ncontent-type: application/octet-stream\r\n\r\n`), archivo, Buffer.from(`\r\n--${f}--\r\n`)]) };
}
const sube = (ruta: string, t: string, a: Buffer, campos = {}) => { const f = formulario(campos, a); return app.inject({ method: 'POST', url: '/api' + ruta, payload: f.payload, headers: { ...f.headers, authorization: `Bearer ${t}` } }); };

test('la regla SQL del tipo vigente coincide con la del paquete común', async () => {
  const fechas = [null, '2027-01-01', '2027-01-10', '2027-02-15'];
  for (const tipo of TIPO_IDS) for (const inicio of fechas) for (const fin of fechas) for (const d of ['2026-12-31', '2027-01-01', '2027-01-10', '2027-01-11', '2027-01-31', '2027-02-16']) {
    const [f] = await bd.q('select tipo_vigente($1, $2, $3, $4) as v', [tipo, inicio, fin, d]);
    assert.equal(f!.v, tipoVigente({ tipo, inicio, fin }, d), JSON.stringify({ tipo, inicio, fin, d }));
  }
});

test('registro, entrada, duplicados y salida', async () => {
  const a = await persona();
  await pide('POST', '/cuentas', null, { nombre: 'B', apellidos: 'C', usuario: a.u.toUpperCase(), correo: 'otro@x.es', clave: 'secreta-123' }, 409);
  await pide('POST', '/cuentas', null, { nombre: 'B', apellidos: 'C', usuario: 'nuevo', correo: a.correo.toUpperCase(), clave: 'secreta-123' }, 409);
  await pide('POST', '/sesiones', null, { correo: a.correo, clave: 'mala' }, 401);
  await pide('POST', '/sesiones', null, { correo: 'nadie@x.es', clave: 'mala' }, 401);
  const s = await pide('POST', '/sesiones', null, { correo: a.correo, clave: 'secreta-123' });
  await pide('DELETE', '/sesiones/actual', s.token); await pide('GET', '/yo', s.token, undefined, 401); await pide('GET', '/yo', a.t);
});
test('la web usa una cookie HttpOnly y las escrituras exigen la cabecera propia', async () => {
  const a = await persona(), r = await app.inject({ method: 'POST', url: '/api/sesiones', headers: { 'x-cliente': 'web' }, payload: { correo: a.correo, clave: 'secreta-123' } });
  assert.equal(r.json().token, undefined); const galleta = r.cookies[0]!; assert.ok(galleta.httpOnly && galleta.sameSite === 'Lax');
  const con = (h: object, method: 'GET' | 'PUT') => app.inject({ method, url: method === 'GET' ? '/api/yo' : '/api/yo/clave', cookies: { apex_sesion: galleta.value }, headers: { ...h }, ...(method === 'PUT' ? { payload: { actual: 'secreta-123', nueva: 'otra-clave-9' } } : {}) });
  assert.equal((await con({}, 'GET')).statusCode, 200); assert.equal((await con({}, 'PUT')).statusCode, 401); assert.equal((await con({ 'x-cliente': 'web' }, 'PUT')).statusCode, 204);
  await pide('GET', '/yo', a.t, undefined, 401); // cambiar la clave cierra las demás sesiones
});
test('recuperar la contraseña: código de un solo uso y cinco intentos', async () => {
  const a = await persona();
  await pide('POST', '/claves/codigo', null, { correo: 'nadie@x.es' }, 204); const antes = cartas.length;
  await pide('POST', '/claves/codigo', null, { correo: a.correo }, 204); assert.equal(cartas.length, antes + 1);
  const codigo = /\d{6}/.exec(cartas.at(-1)!.asunto)![0], malo = codigo === '000000' ? '111111' : '000000';
  await pide('PUT', '/claves', null, { correo: a.correo, codigo: malo, clave: 'nueva-clave-1' }, 400);
  await pide('PUT', '/claves', null, { correo: a.correo, codigo, clave: 'nueva-clave-1' }, 204);
  await pide('PUT', '/claves', null, { correo: a.correo, codigo, clave: 'nueva-clave-2' }, 400);
  await pide('POST', '/sesiones', null, { correo: a.correo, clave: 'nueva-clave-1' });
  await pide('POST', '/claves/codigo', null, { correo: a.correo }, 204); const c2 = /\d{6}/.exec(cartas.at(-1)!.asunto)![0];
  for (let i = 0; i < 5; i++) await pide('PUT', '/claves', null, { correo: a.correo, codigo: c2 === '000000' ? '111111' : '000000', clave: 'nueva-clave-3' }, 400);
  await pide('PUT', '/claves', null, { correo: a.correo, codigo: c2, clave: 'nueva-clave-3' }, 400);
});

test('Descubrir: lo guardado y lo descartado no vuelven; el descarte caduca a los 100 días y Buscar no lo nota', async () => {
  const a = await persona(), b = await persona({ deporte: 'Vela', apellidos: 'Ñúñez Árbol' }), c = await persona({ deporte: 'Vela' }), q = '?deportes=Vela';
  assert.deepEqual((await mazo(a.t, q)).map((x) => x.id).sort(), [b.id, c.id].sort());
  assert.equal((await mazo(a.t, `${q}&excluir=${b.id}`)).length, 1);
  await pide('PUT', `/album/${b.id}`, a.t); await pide('PUT', `/descartes/${c.id}`, a.t);
  assert.equal((await mazo(a.t, q)).length, 0);
  await pide('PUT', `/descartes/${b.id}`, a.t, undefined, 409);
  assert.equal((await pide('GET', '/deportistas' + q, a.t)).total, 2);
  assert.deepEqual((await pide('GET', '/deportistas?q=nunez arb')).elementos.map((x: Cromo) => x.id), [b.id]);
  assert.equal((await pide('GET', '/deportistas?q=%25')).total, 0);
  assert.equal((await pide('GET', '/descartes', a.t))[0].dias, 100);
  await bd.q(`update descartes set hasta = hasta - interval '99 days' where usuario_id = $1`, [a.id]); assert.equal((await mazo(a.t, q)).length, 0);
  await bd.q(`update descartes set hasta = hasta - interval '1 day' where usuario_id = $1`, [a.id]); assert.deepEqual((await mazo(a.t, q)).map((x) => x.id), [c.id]);
  await pide('PUT', `/descartes/${c.id}`, a.t); await pide('DELETE', '/descartes', a.t, { ids: [c.id] }); assert.equal((await mazo(a.t, q)).length, 1);
  await pide('DELETE', `/album/${b.id}`, a.t); assert.equal((await mazo(a.t, q)).length, 2);
});
test('un deportista también colecciona, pero nunca se encuentra a sí mismo', async () => {
  const a = await persona({ deporte: 'Surf' }), b = await persona({ deporte: 'Surf' });
  assert.deepEqual((await mazo(a.t, '?deportes=Surf')).map((x) => x.id), [b.id]);
  assert.deepEqual((await pide('GET', '/deportistas?deportes=Surf', a.t)).elementos.map((x: Cromo) => x.id), [b.id]);
  await pide('PUT', `/album/${a.id}`, a.t, undefined, 400); await pide('PUT', `/album/${b.id}`, a.t);
});
test('al ocultarse sale de las búsquedas, y quien lo tiene lo ve en pausa y no puede escribirle', async () => {
  const fan = await persona(), otro = await persona(), d = await persona({ deporte: 'Golf' });
  await pide('PUT', `/album/${d.id}`, fan.t); await pide('PUT', '/mi-cromo/visibilidad', d.t, { visible: false });
  assert.equal((await pide('GET', '/deportistas?deportes=Golf')).total, 0); assert.equal((await mazo(otro.t, '?deportes=Golf')).length, 0);
  await pide('GET', `/deportistas/${d.id}`, otro.t, undefined, 404); await pide('PUT', `/album/${d.id}`, otro.t, undefined, 404);
  assert.equal((await pide('GET', `/deportistas/${d.id}`, fan.t)).pausa, true); assert.equal((await pide('GET', '/album', fan.t))[0].pausa, true);
  await pide('POST', `/deportistas/${d.id}/mensajes`, fan.t, { motivo: 'saludo', nombre: 'F', correo: 'f@x.es', texto: 'Hola, ¿qué tal?' }, 404);
  await pide('PUT', '/mi-cromo/visibilidad', d.t, { visible: true }); assert.equal((await pide('GET', '/deportistas?deportes=Golf')).total, 1);
});
test('tipos de cromo: cambian solos por fecha, se filtran y cada versión se conserva', async () => {
  const fan = await persona(), d = await persona({ deporte: 'Remo' }), tipo = (c: object) => pide('PUT', '/mi-cromo/tipo', d.t, c);
  await pide('PUT', `/album/${d.id}`, fan.t);
  await pide('PUT', '/mi-cromo/tipo', d.t, { tipo: 'prep', evento: 'Regata' }, 400);
  assert.deepEqual((await tipo({ tipo: 'prep', evento: 'Regata', detalle: 'Final', inicio: dia(5), fin: dia(6) })).tipo, { id: 'prep', evento: 'Regata', detalle: 'Final', dias: 5 });
  await bd.q('update deportistas set inicio = $2, fin = $2 where id = $1', [d.id, dia(0)]);
  assert.equal((await pide('GET', '/deportistas?deportes=Remo&tipos=comp')).total, 1); assert.equal((await pide('GET', '/deportistas?deportes=Remo&tipos=prep')).total, 0);
  await bd.q('select guarda_versiones()');
  await bd.q('update deportistas set inicio = $2, fin = $2 where id = $1', [d.id, dia(-1)]);
  const p: Perfil = await pide('GET', `/deportistas/${d.id}`, fan.t);
  assert.deepEqual([p.tipo.id, p.tipo.evento], ['temp', '']); assert.deepEqual(p.versiones.map((v) => v.tipo).sort(), ['comp', 'prep', 'temp']);
  assert.equal((await tipo({ tipo: 'oro', evento: 'Campeona', inicio: dia(-29) })).tipo.id, 'oro'); assert.equal((await tipo({ tipo: 'oro', evento: 'Campeona', inicio: dia(-30) })).tipo.id, 'temp');
  assert.equal((await pide('GET', `/deportistas/${d.id}`)).versiones.length, 0);
});
test('tazos: los tres primeros van al sobre y se puede elegir cuáles', async () => {
  const d = await persona({ deporte: 'Boxeo' }), otro = await persona({}), ids: string[] = [];
  for (let i = 0; i < 4; i++) ids.push((await pide('POST', '/mi-cromo/logros', d.t, { titulo: `Logro ${i}`, anio: 2020 + i, metal: 'oro', dibujo: 'copa' })).id);
  const tazos = async () => ((await pide('GET', `/deportistas/${d.id}`)) as Perfil).tazos.map((t) => t.titulo);
  assert.deepEqual(await tazos(), ['Logro 0', 'Logro 1', 'Logro 2']);
  await pide('PUT', '/mi-cromo/logros/destacados', d.t, { ids: [ids[3], ids[0]] }); assert.deepEqual(await tazos(), ['Logro 3', 'Logro 0']);
  await pide('DELETE', `/mi-cromo/logros/${ids[0]}`, otro.t, undefined, 404); await pide('DELETE', `/mi-cromo/logros/${ids[0]}`, d.t); assert.deepEqual(await tazos(), ['Logro 3']);
  await pide('POST', '/mi-cromo/logros', d.t, { titulo: 'Un título larguísimo de verdad', anio: 2020, metal: 'oro', dibujo: 'copa' }, 400);
});
test('compartir: por usuario solo lo abre el destinatario; por enlace, cualquiera', async () => {
  const a = await persona(), b = await persona(), c = await persona(), d = await persona({ deporte: 'Judo' }), ajeno = await persona({ deporte: 'Judo' });
  await pide('PUT', `/album/${d.id}`, a.t);
  await pide('POST', '/envios', a.t, { ids: [ajeno.id] }, 400); await pide('POST', '/envios', a.t, { ids: [d.id], para: 'nadie_99' }, 404); await pide('POST', '/envios', a.t, { ids: [d.id], para: a.u }, 400);
  const e = await pide('POST', '/envios', a.t, { ids: [d.id, ajeno.id], para: '@' + b.u });
  assert.equal((await pide('GET', '/yo', b.t)).recibidos, 1); await pide('GET', `/envios/${e.id}`, c.t, undefined, 404); await pide('GET', `/envios/${e.id}`, null, undefined, 404);
  assert.deepEqual((await pide('GET', `/envios/${e.id}`, b.t)).cromos.map((x: Cromo) => x.id), [d.id]); assert.equal((await pide('GET', '/yo', b.t)).recibidos, 0);
  const libre = await pide('POST', '/envios', a.t, { ids: [d.id] }); assert.equal(libre.enlace, `http://web/c/${libre.id}`); assert.equal((await pide('GET', `/envios/${libre.id}`)).cromos.length, 1);
});
test('contacto: un mensaje al día por persona, sin enseñar el correo, y en cola si el servidor falla', async () => {
  const d = await persona({ deporte: 'Rugby' }), m = { motivo: 'fichaje', nombre: 'Club Norte', correo: 'club@norte.es', texto: 'Queremos hablar contigo.' };
  const antes = cartas.length; correoRoto = true; await pide('POST', `/deportistas/${d.id}/mensajes`, null, m, 204); await new Promise((r) => setTimeout(r, 60));
  assert.equal(cartas.length, antes); correoRoto = false; await reparte(bd, async (c) => { cartas.push(c); });
  assert.equal(cartas.length, antes + 1); assert.equal(cartas.at(-1)!.para, d.correo); assert.equal(cartas.at(-1)!.responderA!.address, 'club@norte.es');
  await pide('POST', `/deportistas/${d.id}/mensajes`, null, m, 429); await reparte(bd, async () => assert.fail('no debe repetirse'));
  assert.ok(!JSON.stringify(await pide('GET', `/deportistas/${d.id}`)).includes(d.correo));
  await pide('POST', `/deportistas/${d.id}/mensajes`, d.t, { ...m, correo: 'z@z.es' }, 400);
});
test('archivos: se comprueba el contenido y se borran con la cuenta', async () => {
  const d = await persona({ deporte: 'Surf' }), png = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), Buffer.alloc(64)]), mp4 = Buffer.concat([Buffer.from('\0\0\0\x18ftypmp42', 'latin1'), Buffer.alloc(200)]);
  assert.equal((await sube('/mi-cromo/foto', d.t, Buffer.from('<svg onload=alert(1)>........'))).statusCode, 415); assert.equal((await sube('/mi-cromo/foto', d.t, mp4)).statusCode, 415);
  const f1 = (await sube('/mi-cromo/foto', d.t, png)).json().foto; await sube('/mi-cromo/foto', d.t, png); assert.equal((await app.inject('/api' + f1)).statusCode, 404);
  const v = (await sube('/mi-cromo/videos', d.t, mp4, { titulo: 'Ola', segundos: '12.4' })).json(); assert.deepEqual([v.titulo, v.segundos], ['Ola', 12]);
  const r = await app.inject({ url: '/api' + v.url, headers: { range: 'bytes=0-9' } }); assert.equal(r.statusCode, 206); assert.match(String(r.headers['content-type']), /video\/mp4/);
  assert.equal((await sube('/mi-cromo/foto', d.t, Buffer.concat([png, Buffer.alloc(9 * 1024 * 1024)]))).statusCode, 413); assert.equal(readdirSync(carpeta).length, 2);
  await pide('DELETE', '/yo', d.t, { clave: 'mala' }, 403); await pide('DELETE', '/yo', d.t, { clave: 'secreta-123' }); assert.equal(readdirSync(carpeta).length, 0);
});
test('archivos en la base de datos: sobreviven a un disco vacío y se borran de verdad', async () => {
  const otra = mkdtempSync(join(tmpdir(), 'apex-')), conBd = await crearApp(bd, async () => {}, { ...ajustes, carpeta: otra, limites: false, archivosEnBd: true });
  const d = await persona({ deporte: 'Surf' }), mp4 = Buffer.concat([Buffer.from('\0\0\0\x18ftypmp42', 'latin1'), Buffer.alloc(200, 7)]);
  const subeBd = (a: Buffer) => { const f = formulario({}, a); return conBd.inject({ method: 'POST', url: '/api/mi-cromo/videos', payload: f.payload, headers: { ...f.headers, authorization: `Bearer ${d.t}` } }); };
  try {
    const v = (await subeBd(mp4)).json(), vacia = () => readdirSync(otra).forEach((n) => rmSync(join(otra, n)));
    vacia(); const r = await conBd.inject({ url: '/api' + v.url, headers: { range: 'bytes=0-9' } }); assert.equal(r.statusCode, 206); assert.deepEqual(r.rawPayload, mp4.subarray(0, 10));
    vacia(); assert.deepEqual((await conBd.inject('/api' + v.url)).rawPayload, mp4);
    assert.equal((await subeBd(Buffer.concat([mp4, Buffer.alloc(21 * 1024 * 1024)]))).statusCode, 413);
    assert.equal((await conBd.inject('/api/archivos/..%2f..%2fetc%2fpasswd')).statusCode >= 400, true);
    await conBd.inject({ method: 'DELETE', url: `/api/mi-cromo/videos/${v.id}`, headers: { authorization: `Bearer ${d.t}` } });
    assert.equal((await conBd.inject('/api' + v.url)).statusCode, 404); assert.equal((await bd.q('select 1 from archivos')).length, 0);
  } finally { await conBd.close(); rmSync(otra, { recursive: true }); }
});
test('la demostración se repone si falta y sus fechas no caducan', async () => {
  const deposito = abreDeposito(carpeta, bd, false);
  await mantieneDemo(bd, deposito);
  const tipos = async () => (await bd.q("select c.usuario::text, c.vigente from cromos c join usuarios u on u.id = c.id where u.correo like '%@demo.apextracker.test' order by 1"));
  const antes = await tipos(); assert.equal(antes.length, 16);
  await bd.q("update deportistas set inicio = inicio - 60, fin = fin - 60 where id in (select id from usuarios where correo like '%@demo.apextracker.test')");
  assert.notDeepEqual(await tipos(), antes); await mantieneDemo(bd, deposito); assert.deepEqual(await tipos(), antes);
  await bd.q("delete from usuarios where correo = 'lucas@demo.apextracker.test'"); await mantieneDemo(bd, deposito);
  assert.equal((await bd.q("select 1 from usuarios where correo = 'lucas@demo.apextracker.test'")).length, 1);
});
test('editar el cromo y validar', async () => {
  const d = await persona({ deporte: 'Esquí' }), p = await pide('GET', '/mi-cromo', d.t);
  const c = { deporte: 'Snowboard', posicion: 'Eslalon', club: 'Sierra', dorsal: '45', nacimiento: '1999-05-05', avatar: p.avatar, color1: '#0B8A52', color2: '#FFFFFF', lema: 'Más nieve', bio: '', ciudad: 'Granada', comunidad: 'Andalucía', disponibilidad: 'contrato', stats: [{ clave: 'podios', valor: '9' }], datos: [], trayectoria: [{ periodo: '2024-hoy', club: 'Sierra', detalle: '' }] };
  const e = await pide('PUT', '/mi-cromo', d.t, c); assert.deepEqual([e.deporte, e.stats, e.trayectoria[0].club], ['Snowboard', c.stats, 'Sierra']);
  await pide('PUT', '/mi-cromo', d.t, { ...c, deporte: 'Ajedrez' }, 400); await pide('PUT', '/mi-cromo', d.t, { ...c, nacimiento: dia(-3000) }, 400);
  await pide('POST', '/mi-cromo', d.t, { ...c }, 409); await pide('GET', '/mi-cromo', (await persona()).t, undefined, 404); await pide('GET', '/album', null, undefined, 401);
});

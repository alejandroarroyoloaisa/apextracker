/** Datos ficticios para probar la aplicación. */
import { readFile } from 'node:fs/promises';
import { hoy, type Avatar, type Etapa, type Par, type TipoId } from '@apextracker/comun';
import type { Deposito } from '../src/archivos.ts';
import type { Bd } from '../src/bd.ts';
import { cifraClave } from '../src/seguridad.ts';

interface Ficha { usuario: string; nombre: string; apellidos: string; deporte: string; posicion: string; dorsal: string; color1: string; color2: string; ciudad: string; comunidad: string; club: string; disponibilidad: string; edad: number; lema: string; bio: string; avatar: Avatar; stats: Par[]; datos: Par[]; trayectoria: Etapa[]; videos: string[]; logros: { titulo: string; anio: number; metal: string; dibujo: string; detalle: string }[] }
export const DOMINIO = 'demo.apextracker.test', CLAVE_DEMO = 'apextracker';
const dia = (mas: number) => new Date(Date.parse(hoy()) + mas * 864e5).toISOString().slice(0, 10);
/** tipo, evento, detalle, inicio y fin, en días desde hoy. */
const TIPOS: [TipoId, string?, string?, number?, number?][] = [
  ['temp'], ['temp'], ['oro', 'Campeona nacional', 'Campeonato de España', -6], ['prep', 'Vuelta al Ebro', 'Etapa 1', 23, 30], ['marca', '', 'Kimono y viajes'], ['comp', 'Open de Oporto', 'Cuartos, 11:00', undefined, 3], ['equipo', '', 'Desde septiembre'], ['temp'],
  ['marca', '', 'Calzado y magnesio'], ['equipo', '', 'Desde julio de 2027'], ['marca', '', 'Material de sable'], ['comp', 'Final de Liga', 'Partido 2, 18:00', undefined, 5], ['prep', 'Copa de Szeged', 'K1 500 m', 41, 43], ['prep', 'Europeo', 'Suelo y barra', 9, 12], ['equipo', '', 'Desde julio de 2027'], ['temp'],
];
const leeFichas = async (): Promise<Ficha[]> => JSON.parse(await readFile(new URL('deportistas.json', import.meta.url), 'utf8'));

/** Borra los datos de demostración y los vuelve a crear. No toca las demás cuentas. */
export async function cargaDemo(bd: Bd, deposito: Deposito) {
  const fichas = await leeFichas(), clave = await cifraClave(CLAVE_DEMO);
  const viejos = await bd.q('select archivo from videos v join usuarios u on u.id = v.deportista_id where u.correo like $1 union select foto from deportistas join usuarios using (id) where correo like $1', ['%@' + DOMINIO]);
  await Promise.all(viejos.map((v) => deposito.borra(v.archivo)));

  await bd.transaccion(async (q) => {
    await q('delete from usuarios where correo like $1', ['%@' + DOMINIO]);
    const cuenta = async (nombre: string, apellidos: string, usuario: string, correo: string) => (await q('insert into usuarios (nombre, apellidos, usuario, correo, clave) values ($1, $2, $3, $4, $5) returning id', [nombre, apellidos, usuario, `${correo}@${DOMINIO}`, clave]))[0]!.id as string;
    const ids: string[] = [];
    for (const [i, f] of fichas.entries()) {
      const id = await cuenta(f.nombre, f.apellidos, f.usuario, f.usuario.split('.')[0]!), [tipo, evento = '', detalle = '', inicio, fin] = TIPOS[i]!;
      ids.push(id);
      await q(`insert into deportistas (id, deporte, posicion, club, dorsal, nacimiento, ciudad, comunidad, color1, color2, avatar, lema, bio, disponibilidad, stats, datos, trayectoria, tipo, evento, detalle, inicio, fin) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)`,
        [id, f.deporte, f.posicion, f.club, f.dorsal, dia(-Math.round(f.edad * 365.25) - 100), f.ciudad, f.comunidad, f.color1, f.color2, f.avatar, f.lema, f.bio, f.disponibilidad, JSON.stringify(f.stats), JSON.stringify(f.datos), JSON.stringify(f.trayectoria), tipo, evento, detalle, inicio == null ? null : dia(inicio), fin == null ? null : dia(fin)]);
      for (const [k, l] of f.logros.entries()) await q('insert into logros (deportista_id, titulo, anio, metal, dibujo, detalle, puesto) values ($1, $2, $3, $4, $5, $6, $7)', [id, l.titulo, l.anio, l.metal, l.dibujo, l.detalle, k < 3 ? k + 1 : null]);
      for (const [k, titulo] of f.videos.entries()) {
        const archivo = await deposito.copia(new URL(`videos/${i + 1}-${k + 1}.mp4`, import.meta.url), 'mp4', q);
        await q('insert into videos (deportista_id, titulo, archivo, segundos) values ($1, $2, $3, 6)', [id, titulo, archivo]);
      }
    }
    const lucas = await cuenta('Lucas', 'Prieto', 'lucasprieto', 'lucas');
    for (const quien of [lucas, ids[0]!]) {
      for (const k of [11, 13, 8, 15, 6]) await q('insert into album (usuario_id, deportista_id) values ($1, $2)', [quien, ids[k]]);
      for (const [k, quedan] of [[10, 88], [7, 42], [12, 3]] as const) await q('insert into descartes values ($1, $2, now() + make_interval(days => $3))', [quien, ids[k], quedan]);
      await q('select guarda_versiones($1)', [quien]);
      await q(`insert into versiones (usuario_id, deportista_id, tipo, evento, detalle, dias, obtenida) values ($1, $2, 'temp', '', '', null, now() - interval '90 days'), ($1, $2, 'prep', 'Final de Liga', 'Partido 1', 12, now() - interval '20 days'), ($1, $3, 'temp', '', '', null, now() - interval '60 days')`, [quien, ids[11], ids[13]]);
    }
    const [e] = await q('insert into envios (de, para) values ($1, $2) returning id', [ids[1], lucas]);
    for (const [n, k] of [2, 5, 14].entries()) await q('insert into envios_cromos values ($1, $2, $3)', [e!.id, ids[k], n]);
    await q('update deportistas set visible = false where id = $1', [ids[8]]);
  });
}

/** Para un servidor de prueba: repone las cuentas si falta alguna de las dos principales y mantiene al día las fechas de los cromos. */
export async function mantieneDemo(bd: Bd, deposito: Deposito) {
  const [n] = await bd.q('select count(*)::int as n from usuarios where correo = any($1::citext[])', [['lucas', 'marina'].map((c) => `${c}@${DOMINIO}`)]);
  if (n!.n < 2) return cargaDemo(bd, deposito);
  // Solo los cromos que siguen como se cargaron: si alguien ha cambiado el suyo, se respeta.
  for (const [i, f] of (await leeFichas()).entries()) {
    const [tipo, evento = '', , inicio, fin] = TIPOS[i]!;
    if (inicio == null && fin == null) continue;
    await bd.q('update deportistas d set inicio = $4, fin = $5 from usuarios u where u.id = d.id and u.usuario = $1 and u.correo like $6 and d.tipo = $2 and d.evento = $3',
      [f.usuario, tipo, evento, inicio == null ? null : dia(inicio), fin == null ? null : dia(fin), '%@' + DOMINIO]);
  }
}

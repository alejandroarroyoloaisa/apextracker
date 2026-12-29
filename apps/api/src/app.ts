import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import limite from '@fastify/rate-limit';
import estaticos from '@fastify/static';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import * as E from '@apextracker/comun';
import type { Ajustes } from './ajustes.ts';
import { abreDeposito } from './archivos.ts';
import type { Bd, Consulta, Fila } from './bd.ts';
import { reparte, type Cartero } from './correo.ts';
import { cifraClave, compruebaClave, mismoResumen, nuevoCodigo, nuevoToken, resumen } from './seguridad.ts';

declare module 'fastify' { interface FastifyRequest { usuarioId: string | null } }

export class Fallo extends Error {
  estado: number;
  constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado; }
}
const Id = z.object({ id: z.uuid('Ese enlace no es válido.') });
const POR_PAGINA = 30, COOKIE = 'apex_sesion', DIAS_SESION = 60;

const aCromo = (f: Fila): E.Cromo => ({
  id: f.id, cod: String(f.numero).padStart(3, '0'), nombre: f.nombre, apellidos: f.apellidos, deporte: f.deporte, posicion: f.posicion, club: f.club, comunidad: f.comunidad,
  edad: f.edad, dorsal: f.dorsal, color1: f.color1, color2: f.color2, foto: f.foto, avatar: f.avatar, lema: f.lema, bio: f.bio, disponibilidad: f.disponibilidad, pausa: !f.visible,
  tipo: { id: f.vigente, evento: f.evento_hoy, detalle: f.detalle_hoy, dias: f.dias }, tazos: f.tazos, stats: f.stats, enAlbum: Boolean(f.en_album),
});
const aLogro = (l: Fila): E.Logro => ({ id: l.id, titulo: l.titulo, anio: l.anio, metal: l.metal, dibujo: l.dibujo, detalle: l.detalle, destacado: l.puesto != null });
const aVideo = (v: Fila): E.Video => ({ id: v.id, titulo: v.titulo, url: v.archivo, portada: null, segundos: v.segundos });
const EN_ALBUM = (n: number) => `exists (select 1 from album a where a.usuario_id = $${n}::uuid and a.deportista_id = c.id) as en_album`;

export async function crearApp(bd: Bd, cartero: Cartero, aj: Ajustes) {
  const app = Fastify({ logger: false, trustProxy: aj.proxy, bodyLimit: 256 * 1024 }), { q } = bd, deposito = abreDeposito(aj.carpeta, bd, aj.archivosEnBd);
  mkdirSync(aj.carpeta, { recursive: true });
  app.decorateRequest('usuarioId', null);
  await app.register(cookie);
  await app.register(cors, { origin: aj.origenes, credentials: true, methods: ['GET', 'POST', 'PUT', 'DELETE'] });
  await app.register(multipart, { limits: { files: 1, fields: 5, fileSize: E.MAX_VIDEO_MB * 1024 * 1024 } });
  if (aj.limites) await app.register(limite, { max: 300, timeWindow: '1 minute', allowList: (r) => !r.url.startsWith('/api/') || r.url.startsWith('/api/archivos/'), errorResponseBuilder: () => new Fallo(429, 'Demasiadas peticiones seguidas. Espera un momento.') });
  const tope = (max: number, timeWindow: string) => ({ config: { rateLimit: { max, timeWindow } } });

  app.addHook('onSend', async (_r, res) => { res.header('x-content-type-options', 'nosniff').header('referrer-policy', 'strict-origin-when-cross-origin').header('x-frame-options', 'DENY'); });
  app.setErrorHandler((e: any, _r, res) => {
    if (e instanceof Fallo) return res.code(e.estado).send({ error: e.message });
    if (e instanceof z.ZodError) return res.code(400).send({ error: e.issues[0]?.message ?? 'Revisa los datos.' });
    if (e.constraint === 'usuario_unico') return res.code(409).send({ error: 'Ese nombre de usuario ya está cogido.' });
    if (e.constraint === 'correo_unico') return res.code(409).send({ error: 'Ya hay una cuenta con ese correo.' });
    if (e.statusCode && e.statusCode < 500) return res.code(e.statusCode).send({ error: e.statusCode === 413 ? 'El archivo es demasiado grande.' : 'La petición no es válida.' });
    console.error(e);
    return res.code(500).send({ error: 'Algo ha fallado en el servidor. Vuelve a intentarlo.' });
  });

  /* ---------- Sesión ---------- */
  app.addHook('preHandler', async (r) => {
    const cab = r.headers.authorization, galleta = r.cookies[COOKIE], token = cab?.startsWith('Bearer ') ? cab.slice(7) : galleta;
    if (!token) return;
    // Una web ajena puede provocar peticiones con la cookie, pero no añadir esta cabecera.
    if (!cab && r.method !== 'GET' && !r.headers['x-cliente']) return;
    const [s] = await q('select usuario_id from sesiones where token = $1 and caduca > now()', [resumen(token)]);
    r.usuarioId = s?.usuario_id ?? null;
  });
  const yo = (r: FastifyRequest) => { if (!r.usuarioId) throw new Fallo(401, 'Entra en tu cuenta para continuar.'); return r.usuarioId; };
  const mio = async (r: FastifyRequest) => { const id = yo(r); if (!(await q('select 1 from deportistas where id = $1', [id])).length) throw new Fallo(404, 'Todavía no has creado tu cromo.'); return id; };

  async function verUsuario(id: string): Promise<E.Usuario> {
    const [u] = await q(`select u.*, d.id is not null as es_deportista, coalesce(d.visible, false) as visible,
      (select count(*)::int from album where usuario_id = u.id) as album, (select count(*)::int from descartes where usuario_id = u.id and hasta > now()) as descartados,
      (select count(*)::int from envios where para = u.id and not visto) as recibidos from usuarios u left join deportistas d using (id) where u.id = $1`, [id]);
    if (!u) throw new Fallo(401, 'Entra en tu cuenta para continuar.');
    return { id: u.id, nombre: u.nombre, apellidos: u.apellidos, usuario: u.usuario, correo: u.correo, esDeportista: u.es_deportista, visible: u.visible, album: u.album, descartados: u.descartados, recibidos: u.recibidos };
  }
  async function abreSesion(r: FastifyRequest, res: FastifyReply, id: string) {
    const token = nuevoToken(), usuario = await verUsuario(id);
    await q(`insert into sesiones values ($1, $2, now() + make_interval(days => $3))`, [resumen(token), id, DIAS_SESION]);
    if (r.headers['x-cliente'] !== 'web') return { usuario, token };
    res.setCookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: aj.cookieSegura, path: '/', maxAge: DIAS_SESION * 86400 });
    return { usuario };
  }
  const exigeClave = async (id: string, clave: string) => {
    const [u] = await q('select clave from usuarios where id = $1', [id]);
    if (!(await compruebaClave(clave, u?.clave))) throw new Fallo(403, 'La contraseña no es correcta.');
  };

  await app.register(async (api) => {
    if (aj.archivosEnBd) api.addHook('onRequest', async (r) => { const n = /^\/api\/archivos\/([^/?]+)/.exec(r.url)?.[1]; if (n) await deposito.recupera(n); });
    await api.register(estaticos, { root: aj.carpeta, prefix: '/archivos/', decorateReply: false, index: false, dotfiles: 'ignore', immutable: true, maxAge: '30d' });
    api.get('/salud', async () => { await q('select 1'); return { ok: true }; });

    api.post('/cuentas', tope(10, '10 minutes'), async (r, res) => {
      const c = E.Registro.parse(r.body);
      const [u] = await q('insert into usuarios (nombre, apellidos, usuario, correo, clave) values ($1, $2, $3, $4, $5) returning id', [c.nombre, c.apellidos, c.usuario, c.correo, await cifraClave(c.clave)]);
      res.code(201);
      return abreSesion(r, res, u!.id);
    });
    api.post('/sesiones', tope(10, '1 minute'), async (r, res) => {
      const c = E.Entrada.parse(r.body), [u] = await q('select id, clave from usuarios where correo = $1', [c.correo]);
      if (!(await compruebaClave(c.clave, u?.clave))) throw new Fallo(401, 'El correo o la contraseña no son correctos.');
      return abreSesion(r, res, u!.id);
    });
    api.delete('/sesiones/actual', async (r, res) => {
      const token = r.headers.authorization?.slice(7) ?? r.cookies[COOKIE];
      if (token && r.usuarioId) await q('delete from sesiones where token = $1', [resumen(token)]);
      return res.clearCookie(COOKIE, { path: '/' }).code(204).send();
    });
    api.post('/claves/codigo', tope(5, '10 minutes'), async (r, res) => {
      const { correo } = E.PideCodigo.parse(r.body), [u] = await q('select id, nombre from usuarios where correo = $1', [correo]);
      if (u) {
        const codigo = nuevoCodigo();
        await q(`insert into codigos (usuario_id, resumen, caduca) values ($1, $2, now() + interval '15 minutes') on conflict (usuario_id) do update set resumen = excluded.resumen, caduca = excluded.caduca, intentos = 0`, [u.id, resumen(codigo)]);
        cartero({ para: correo, asunto: `${codigo} es tu código de ApexTracker`, texto: `Hola, ${u.nombre}:\n\nTu código para cambiar la contraseña es ${codigo}. Caduca en 15 minutos.\n\nSi no lo has pedido tú, no tienes que hacer nada.\n\nApexTracker` }).catch((e) => console.error('Código sin enviar:', e.message));
      }
      return res.code(204).send();
    });
    api.put('/claves', tope(10, '10 minutes'), async (r, res) => {
      const c = E.ClaveNueva.parse(r.body);
      // El intento se cuenta antes de comparar, para que varias peticiones a la vez no salten el límite.
      const [f] = await q(`update codigos set intentos = intentos + 1 where usuario_id = (select id from usuarios where correo = $1) and caduca > now() and intentos < 5 returning usuario_id, resumen`, [c.correo]);
      if (!f || !mismoResumen(f.resumen, resumen(c.codigo))) throw new Fallo(400, 'El código no es correcto o ha caducado.');
      const clave = await cifraClave(c.clave);
      await bd.transaccion(async (t) => {
        await t('delete from codigos where usuario_id = $1', [f.usuario_id]);
        await t('update usuarios set clave = $2 where id = $1', [f.usuario_id, clave]);
        await t('delete from sesiones where usuario_id = $1', [f.usuario_id]);
      });
      return res.code(204).send();
    });

    /* ---------- Mi cuenta ---------- */
    api.get('/yo', async (r) => verUsuario(yo(r)));
    api.put('/yo', tope(20, '10 minutes'), async (r) => {
      const id = yo(r), c = E.CambioDatos.parse(r.body), [u] = await q('select correo from usuarios where id = $1', [id]);
      if (u!.correo.toLowerCase() !== c.correo) { if (!c.claveActual) throw new Fallo(403, 'Para cambiar el correo, escribe tu contraseña.'); await exigeClave(id, c.claveActual); }
      await q('update usuarios set nombre = $2, apellidos = $3, usuario = $4, correo = $5 where id = $1', [id, c.nombre, c.apellidos, c.usuario, c.correo]);
      return verUsuario(id);
    });
    api.put('/yo/clave', tope(10, '10 minutes'), async (r, res) => {
      const id = yo(r), c = E.CambioClave.parse(r.body), token = r.headers.authorization?.slice(7) ?? r.cookies[COOKIE]!;
      await exigeClave(id, c.actual);
      await q('update usuarios set clave = $2 where id = $1', [id, await cifraClave(c.nueva)]);
      await q('delete from sesiones where usuario_id = $1 and token <> $2', [id, resumen(token)]);
      return res.code(204).send();
    });
    api.delete('/yo', tope(10, '10 minutes'), async (r, res) => {
      const id = yo(r); await exigeClave(id, E.BorraCuenta.parse(r.body).clave);
      const archivos = await q('select foto as a from deportistas where id = $1 union all select archivo from videos where deportista_id = $1', [id]);
      await q('delete from usuarios where id = $1', [id]);
      await Promise.all(archivos.map((f) => deposito.borra(f.a)));
      return res.clearCookie(COOKIE, { path: '/' }).code(204).send();
    });

    /* ---------- Descubrir y buscar ---------- */
    const FILTRO = `(cardinality($2::text[]) = 0 or c.deporte = any($2)) and (cardinality($3::text[]) = 0 or c.disponibilidad = any($3)) and (cardinality($4::text[]) = 0 or c.vigente = any($4)) and ($5 = '' or c.comunidad = $5) and c.edad <= $6`;
    const valores = (id: string | null, f: E.Filtros) => [id, f.deportes, f.disponibilidad, f.tipos, f.comunidad, f.edadMax];
    api.get('/descubrir', async (r) => {
      const id = yo(r), f = E.ConsultaMazo.parse(r.query);
      return (await q(`select c.*, false as en_album from cromos c where c.visible and c.id <> $1 and ${FILTRO} and c.id <> all($7::uuid[])
        and not exists (select 1 from album a where a.usuario_id = $1 and a.deportista_id = c.id)
        and not exists (select 1 from descartes x where x.usuario_id = $1 and x.deportista_id = c.id and x.hasta > now()) order by random() limit 10`, [...valores(id, f), f.excluir])).map(aCromo);
    });
    api.get('/deportistas', async (r): Promise<E.Pagina<E.Cromo>> => {
      const f = E.ConsultaBusqueda.parse(r.query), orden = { apellido: '', deporte: 'c.deporte collate "es-x-icu",', joven: 'c.nacimiento desc,' }[f.orden];
      const patron = '%' + f.q.replace(/[\\%_]/g, '\\$&') + '%';
      const filas = await q(`select c.*, ${EN_ALBUM(1)}, count(*) over ()::int as total from cromos c where c.visible and ($1::uuid is null or c.id <> $1) and ${FILTRO}
        and (sin_tildes(c.nombre || ' ' || c.apellidos) like sin_tildes($7) or sin_tildes(c.club) like sin_tildes($7))
        order by ${orden} c.apellidos collate "es-x-icu", c.nombre, c.id limit ${POR_PAGINA} offset $8`, [...valores(r.usuarioId, f), patron, f.desde]);
      return { total: filas[0]?.total ?? 0, elementos: filas.map(aCromo) };
    });

    async function verPerfil(id: string, quien: string | null, cq: Consulta = q): Promise<E.Perfil> {
      if (quien) await cq('select guarda_versiones($1, $2)', [quien, id]);
      const [c] = await cq(`select c.*, ${EN_ALBUM(2)}, exists (select 1 from descartes x where x.usuario_id = $2::uuid and x.deportista_id = c.id and x.hasta > now()) as descartado from cromos c where c.id = $1`, [id, quien]);
      if (!c || (!c.visible && !c.en_album && quien !== id)) throw new Fallo(404, 'Este perfil no existe o está oculto.');
      const [videos, logros, versiones] = await Promise.all([
        cq('select * from videos where deportista_id = $1 order by creado', [id]), cq('select * from logros where deportista_id = $1 order by puesto nulls last, anio desc, creado desc', [id]),
        cq('select tipo, evento, detalle, dias, obtenida from versiones where usuario_id = $1 and deportista_id = $2 order by obtenida', [quien, id]),
      ]);
      return { ...aCromo(c), ciudad: c.ciudad, datos: c.datos, trayectoria: c.trayectoria, videos: videos.map(aVideo), logros: logros.map(aLogro), versiones: versiones as E.Version[], mio: quien === id, descartado: c.descartado };
    }
    api.get('/deportistas/:id', async (r) => verPerfil(Id.parse(r.params).id, r.usuarioId));
    api.post('/deportistas/:id/mensajes', tope(8, '1 hour'), async (r, res) => {
      const { id } = Id.parse(r.params), m = E.Mensaje.parse(r.body);
      if (r.usuarioId === id) throw new Fallo(400, 'No puedes escribirte a ti mismo.');
      const nuevo = await bd.transaccion(async (t) => {
        const [d] = await t('select 1 from deportistas where id = $1 and visible for update', [id]);
        if (!d) throw new Fallo(404, 'Este perfil no existe o está oculto.');
        if ((await t(`select 1 from mensajes where deportista_id = $1 and correo = $2 and creado > now() - interval '1 day'`, [id, m.correo])).length) throw new Fallo(429, 'Ya le has escrito hoy. Espera su respuesta en tu correo.');
        return (await t('insert into mensajes (deportista_id, motivo, nombre, correo, texto) values ($1, $2, $3, $4, $5) returning id', [id, m.motivo, m.nombre, m.correo, m.texto]))[0]!.id as string;
      });
      reparte(bd, cartero, nuevo).catch((e) => console.error(e));
      return res.code(204).send();
    });

    /* ---------- Álbum, descartes y envíos ---------- */
    api.get('/album', async (r) => {
      const id = yo(r); await q('select guarda_versiones($1)', [id]);
      return (await q('select c.*, true as en_album from album a join cromos c on c.id = a.deportista_id where a.usuario_id = $1 order by a.pegado', [id])).map(aCromo);
    });
    api.put('/album/:id', async (r, res) => {
      const quien = yo(r), { id } = Id.parse(r.params);
      if (quien === id) throw new Fallo(400, 'Tu propio cromo no va en tu álbum.');
      await bd.transaccion(async (t) => {
        if (!(await t('select 1 from deportistas where id = $1 and (visible or exists (select 1 from album where usuario_id = $2 and deportista_id = $1))', [id, quien])).length) throw new Fallo(404, 'Este perfil no existe o está oculto.');
        await t('delete from descartes where usuario_id = $1 and deportista_id = $2', [quien, id]);
        await t('insert into album (usuario_id, deportista_id) values ($1, $2) on conflict do nothing', [quien, id]);
        await t('select guarda_versiones($1, $2)', [quien, id]);
      });
      return res.code(204).send();
    });
    api.delete('/album/:id', async (r, res) => { await q('delete from album where usuario_id = $1 and deportista_id = $2', [yo(r), Id.parse(r.params).id]); return res.code(204).send(); });
    api.get('/descartes', async (r): Promise<E.Descarte[]> =>
      (await q(`select c.*, false as en_album, ceil(extract(epoch from x.hasta - now()) / 86400)::int as quedan from descartes x join cromos c on c.id = x.deportista_id where x.usuario_id = $1 and x.hasta > now() and c.visible order by x.hasta`, [yo(r)])).map((f) => ({ cromo: aCromo(f), dias: f.quedan })));
    api.put('/descartes/:id', async (r, res) => {
      const quien = yo(r), { id } = Id.parse(r.params);
      if (quien === id) throw new Fallo(400, 'No puedes descartarte a ti mismo.');
      if ((await q('select 1 from album where usuario_id = $1 and deportista_id = $2', [quien, id])).length) throw new Fallo(409, 'Ese cromo está en tu álbum.');
      const h = await q(`insert into descartes (usuario_id, deportista_id) select $1, id from deportistas where id = $2 on conflict (usuario_id, deportista_id) do update set hasta = excluded.hasta returning 1`, [quien, id]);
      if (!h.length) throw new Fallo(404, 'Este perfil no existe o está oculto.');
      return res.code(204).send();
    });
    api.delete('/descartes', async (r, res) => { await q('delete from descartes where usuario_id = $1 and deportista_id = any($2::uuid[])', [yo(r), E.Ids.parse(r.body).ids]); return res.code(204).send(); });

    api.post('/envios', tope(30, '1 hour'), async (r, res) => {
      const quien = yo(r), c = E.Compartir.parse(r.body);
      const sale = await bd.transaccion(async (t) => {
        let para: Fila | undefined;
        if (c.para) {
          [para] = await t('select id, usuario from usuarios where usuario = $1', [c.para]);
          if (!para) throw new Fallo(404, `No hay nadie con el usuario @${c.para}.`);
          if (para.id === quien) throw new Fallo(400, 'Ese usuario eres tú.');
        }
        // Se comparten cromos del propio álbum, y también el cromo de uno mismo.
        const ids = (await t('select d.id from deportistas d where d.visible and d.id = any($2::uuid[]) and (d.id = $1 or exists (select 1 from album a where a.usuario_id = $1 and a.deportista_id = d.id))', [quien, c.ids])).map((f) => f.id);
        const orden = c.ids.filter((i) => ids.includes(i));
        if (!orden.length) throw new Fallo(400, 'Esos cromos no se pueden compartir ahora.');
        const [e] = await t('insert into envios (de, para) values ($1, $2) returning id', [quien, para?.id ?? null]);
        await t('insert into envios_cromos select $1, i, n from unnest($2::uuid[]) with ordinality as x(i, n) on conflict do nothing', [e!.id, orden]);
        return { id: e!.id as string, para: (para?.usuario ?? null) as string | null };
      });
      return res.code(201).send({ ...sale, enlace: `${aj.urlWeb}/c/${sale.id}` });
    });
    api.get('/envios', async (r): Promise<E.Envio[]> =>
      (await q(`select e.*, u.nombre, u.usuario, (select count(*)::int from envios_cromos x join deportistas d on d.id = x.deportista_id where x.envio_id = e.id and d.visible) as total from envios e join usuarios u on u.id = e.de where e.para = $1 order by e.creado desc limit 100`, [yo(r)]))
        .map((e) => ({ id: e.id, de: { nombre: e.nombre, usuario: e.usuario }, creado: e.creado, visto: e.visto, total: e.total })));
    api.get('/envios/:id', async (r): Promise<E.EnvioAbierto> => {
      const { id } = Id.parse(r.params), [e] = await q('select e.*, u.nombre, u.usuario from envios e join usuarios u on u.id = e.de where e.id = $1', [id]);
      // El enlace es público solo si se creó sin destinatario.
      if (!e || (e.para && r.usuarioId !== e.para && r.usuarioId !== e.de)) throw new Fallo(404, 'Este álbum no existe o no es para ti.');
      if (e.para && e.para === r.usuarioId) await q('update envios set visto = true where id = $1', [id]);
      const cromos = await q(`select c.*, ${EN_ALBUM(2)} from envios_cromos x join cromos c on c.id = x.deportista_id where x.envio_id = $1 and c.visible order by x.orden`, [id, r.usuarioId]);
      return { id, de: { nombre: e.nombre, usuario: e.usuario }, creado: e.creado, cromos: cromos.map(aCromo) };
    });

    /* ---------- Mi faceta de deportista ---------- */
    async function verMio(id: string): Promise<E.MiPerfil> {
      const p = await verPerfil(id, id), [d] = await q('select nacimiento, visible, tipo, evento, detalle, inicio, fin from deportistas where id = $1', [id]);
      return { ...p, nacimiento: d!.nacimiento, visible: d!.visible, declarado: { tipo: d!.tipo, evento: d!.evento, detalle: d!.detalle, inicio: d!.inicio, fin: d!.fin } };
    }
    api.post('/mi-cromo', async (r, res) => {
      const id = yo(r), c = E.AltaDeportista.parse(r.body);
      const h = await q('insert into deportistas (id, deporte, posicion, club, dorsal, nacimiento, avatar) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing returning 1', [id, c.deporte, c.posicion, c.club, c.dorsal, c.nacimiento, c.avatar]);
      if (!h.length) throw new Fallo(409, 'Ya tienes un cromo.');
      return res.code(201).send(await verMio(id));
    });
    api.get('/mi-cromo', async (r) => verMio(await mio(r)));
    api.put('/mi-cromo', async (r) => {
      const id = await mio(r), c = E.CambioCromo.parse(r.body);
      await q(`update deportistas set deporte = $2, posicion = $3, club = $4, dorsal = $5, nacimiento = $6, avatar = $7, color1 = $8, color2 = $9, lema = $10, bio = $11, ciudad = $12, comunidad = $13, disponibilidad = $14, stats = $15, datos = $16, trayectoria = $17 where id = $1`,
        [id, c.deporte, c.posicion, c.club, c.dorsal, c.nacimiento, c.avatar, c.color1, c.color2, c.lema, c.bio, c.ciudad, c.comunidad, c.disponibilidad, JSON.stringify(c.stats), JSON.stringify(c.datos), JSON.stringify(c.trayectoria)]);
      return verMio(id);
    });
    api.put('/mi-cromo/visibilidad', async (r, res) => {
      const id = await mio(r); await q('update deportistas set visible = $2 where id = $1', [id, E.Visibilidad.parse(r.body).visible]); await q('select guarda_versiones(null, $1)', [id]);
      return res.code(204).send();
    });
    api.put('/mi-cromo/tipo', async (r) => {
      const id = await mio(r), c = E.CambioTipo.parse(r.body), conFechas = ['prep', 'comp', 'oro'].includes(c.tipo);
      await bd.transaccion(async (t) => {
        await t('update deportistas set tipo = $2, evento = $3, detalle = $4, inicio = $5, fin = $6 where id = $1', [id, c.tipo, c.tipo === 'temp' ? '' : c.evento, c.tipo === 'temp' ? '' : c.detalle, conFechas && c.tipo !== 'comp' ? (c.inicio ?? null) : null, c.tipo === 'prep' || c.tipo === 'comp' ? (c.fin ?? null) : null]);
        await t('select guarda_versiones(null, $1)', [id]);
      });
      return verMio(id);
    });

    const recibe = async (r: FastifyRequest, clase: 'foto' | 'video') => {
      const campos: Record<string, string> = {}; let ruta = '';
      const max = clase === 'foto' ? E.MAX_FOTO_MB : aj.archivosEnBd ? E.MAX_VIDEO_BD_MB : E.MAX_VIDEO_MB;
      for await (const p of r.parts({ limits: { fileSize: max * 1024 * 1024 } })) {
        if (p.type !== 'file') { campos[p.fieldname] = String(p.value); continue; }
        const g = await deposito.guarda(p.file, clase);
        if (g.error === 'grande') throw new Fallo(413, `El archivo pesa demasiado: como mucho ${max} MB.`);
        if (g.error === 'lleno') throw new Fallo(507, 'No queda espacio para más fotos y vídeos en este servidor de prueba.');
        if (g.error) throw new Fallo(415, clase === 'foto' ? 'Sube una foto en JPG, PNG o WebP.' : 'Sube un vídeo en MP4, MOV o WebM.');
        ruta = g.ruta!;
      }
      if (!ruta) throw new Fallo(400, 'Falta el archivo.');
      return { ruta, campos };
    };
    api.post('/mi-cromo/foto', tope(30, '1 hour'), async (r) => {
      const id = await mio(r), { ruta } = await recibe(r, 'foto'), [antes] = await q('select foto from deportistas where id = $1', [id]);
      await q('update deportistas set foto = $2 where id = $1', [id, ruta]); await deposito.borra(antes?.foto);
      return { foto: ruta };
    });
    api.delete('/mi-cromo/foto', async (r, res) => {
      const id = await mio(r), [antes] = await q('select foto from deportistas where id = $1', [id]);
      await q('update deportistas set foto = null where id = $1', [id]); await deposito.borra(antes?.foto);
      return res.code(204).send();
    });
    api.post('/mi-cromo/videos', tope(20, '1 hour'), async (r, res) => {
      const id = await mio(r);
      if ((await q('select count(*)::int as n from videos where deportista_id = $1', [id]))[0]!.n >= 10) throw new Fallo(409, 'Como mucho 10 vídeos. Borra alguno antes de subir otro.');
      const { ruta, campos } = await recibe(r, 'video'), titulo = (campos.titulo ?? '').trim().slice(0, 60) || 'Vídeo', s = Math.round(Number(campos.segundos));
      const [v] = await q('insert into videos (deportista_id, titulo, archivo, segundos) values ($1, $2, $3, $4) returning *', [id, titulo, ruta, s > 0 && s < 86400 ? s : 0]);
      return res.code(201).send(aVideo(v!));
    });
    api.delete('/mi-cromo/videos/:id', async (r, res) => {
      const [v] = await q('delete from videos where id = $1 and deportista_id = $2 returning archivo', [Id.parse(r.params).id, yo(r)]);
      if (!v) throw new Fallo(404, 'Ese vídeo ya no existe.');
      await deposito.borra(v.archivo);
      return res.code(204).send();
    });
    api.post('/mi-cromo/logros', async (r, res) => {
      const id = await mio(r), c = E.LogroNuevo.parse(r.body);
      const l = await bd.transaccion(async (t) => {
        await t('select 1 from deportistas where id = $1 for update', [id]);
        const usados = await t('select puesto from logros where deportista_id = $1', [id]);
        if (usados.length >= 60) throw new Fallo(409, 'Como mucho 60 tazos.');
        const libre = [1, 2, 3].find((n) => !usados.some((u) => u.puesto === n)) ?? null;
        return (await t('insert into logros (deportista_id, titulo, anio, metal, dibujo, detalle, puesto) values ($1, $2, $3, $4, $5, $6, $7) returning *', [id, c.titulo, c.anio, c.metal, c.dibujo, c.detalle, libre]))[0]!;
      });
      return res.code(201).send(aLogro(l));
    });
    api.put('/mi-cromo/logros/destacados', async (r, res) => {
      const id = await mio(r), { ids } = E.Destacados.parse(r.body);
      await q('update logros set puesto = array_position($2::uuid[], id) where deportista_id = $1', [id, ids]);
      return res.code(204).send();
    });
    api.delete('/mi-cromo/logros/:id', async (r, res) => {
      if (!(await q('delete from logros where id = $1 and deportista_id = $2 returning 1', [Id.parse(r.params).id, yo(r)])).length) throw new Fallo(404, 'Ese logro ya no existe.');
      return res.code(204).send();
    });
  }, { prefix: '/api' });

  /* En producción, la misma API sirve la web ya compilada. */
  const web = fileURLToPath(new URL('../../web/dist', import.meta.url)), hayWeb = existsSync(web);
  if (hayWeb) await app.register(estaticos, { root: web, prefix: '/' });
  app.setNotFoundHandler((r, res) => (hayWeb && r.method === 'GET' && !r.url.startsWith('/api') ? res.sendFile('index.html', web) : res.code(404).send({ error: 'No encontrado.' })));
  return app;
}

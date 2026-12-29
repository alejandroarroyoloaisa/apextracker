import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { cabeceraSvg, colorFranja, duracion, faltan, Mensaje, MOTIVOS, nombreDisponibilidad, nombreTipo, plural, porcentajeBoceto, primerError, textoSobre, TIPOS, type MotivoId, type Perfil as TPerfil, type Video } from '@apextracker/comun';
import { useAccion, useApp, useDatos } from '@apextracker/comun/react';
import { Cabecera, Campo, Cargando, Cromo, Error, Fallo, Icono, nombreDe, Opcion, TazoGira } from '../piezas.tsx';

function PanelTipo({ p }: { p: TPerfil }) {
  const t = p.tipo;
  if (p.pausa) return <section className="tipo-panel pausa"><h2>Perfil en pausa</h2><p>{p.mio ? 'Tu cromo está oculto. Actívalo desde Cuenta cuando quieras.' : `${p.nombre} no está visible ahora mismo. Conservas su cromo y volverá a la normalidad si reactiva su perfil.`}</p></section>;
  const titulo = { temp: nombreDisponibilidad(p.disponibilidad), equipo: 'Disponible para fichar', marca: 'Espacio para tu marca', prep: t.evento, comp: t.evento, oro: t.evento }[t.id], cta = { equipo: 'Proponer un fichaje', marca: 'Proponer un patrocinio' }[t.id as string];
  return <section className={'tipo-panel t-' + t.id}><div><span className="pastilla">{nombreTipo(t.id)}</span><div className="fila"><div><h2>{titulo}</h2><p>{t.id === 'temp' ? p.club : t.detalle}</p></div>{t.id === 'prep' && <div className="cuenta-atras" aria-label={faltan(t.dias)}><b>{t.dias}</b>{t.dias === 1 ? 'día' : 'días'}</div>}</div>{t.id === 'prep' && <div className="barra"><i style={{ width: porcentajeBoceto(t.dias) + '%' }} /></div>}{cta && !p.mio && <Link className="boton ancho" to={`/d/${p.id}/contacto`} state={{ motivo: t.id === 'equipo' ? 'fichaje' : 'patrocinio' }}>{cta}</Link>}</div></section>;
}
function Reproductor({ v, cierra }: { v: Video; cierra: () => void }) {
  const { api } = useApp(), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="reproductor" aria-label={v.titulo} onClose={cierra} onClick={(e) => e.target === ref.current && ref.current.close()}><div className="fila"><h2>{v.titulo}</h2><button className="cuadro" aria-label="Cerrar el vídeo" onClick={() => ref.current?.close()}><Icono n="equis" /></button></div><video src={api.archivo(v.url)} controls autoPlay playsInline /></dialog>;
}
export function Perfil() {
  const { id = '' } = useParams(), { api, usuario, refrescar } = useApp(), ir = useNavigate(), sitio = useLocation(), d = useDatos(() => api.perfil(id), [api, id, usuario?.id]), a = useAccion(), [video, ponVideo] = useState<Video | null>(null), p = d.datos;
  useEffect(() => { if (p) document.title = `${nombreDe(p)} · ApexTracker`; return () => { document.title = 'ApexTracker'; }; }, [p?.id]);
  if (d.error && !p) return <><Cabecera t="Perfil" /><div className="hoja"><Fallo error={d.error} otra={d.recargar} /></div></>;
  if (!p) return <Cargando />;
  const franja = colorFranja(p.color1, p.color2), entra = () => ir('/entrar', { state: { a: sitio.pathname } });
  const album = () => (usuario ? a.hacer(async () => { if (p.enAlbum && p.pausa && !confirm(`${p.nombre} está en pausa. Si quitas su cromo, no podrás recuperarlo hasta que vuelva. ¿Quitarlo?`)) return; await (p.enAlbum ? api.quitar(p.id) : api.guardar(p.id)); if (p.enAlbum && p.pausa) return ir('/album'); await Promise.all([d.recargar(), refrescar()]); }) : entra());
  return <article className="perfil">
    <Cabecera t={<span className="solo-ancho">{nombreDe(p)}</span>}>{usuario && !p.pausa && (p.enAlbum || p.mio) && <Link className="cuadro" aria-label="Compartir este cromo" to="/compartir" state={{ ids: [p.id] }}><Icono n="enviar" /></Link>}</Cabecera>
    <div className="perfil-rejilla"><div className="perfil-izq"><div className="escena" aria-hidden="true" dangerouslySetInnerHTML={{ __html: cabeceraSvg(p, { foto: api.archivo }) }} />
      <div className="franja" style={{ background: franja, color: textoSobre(franja) }}><h1>{nombreDe(p)}</h1><p className="fuerte">{p.deporte}, {p.posicion}</p><p>{p.club}. {nombreDisponibilidad(p.disponibilidad)}</p>{p.lema && <p className="lema">{p.lema}</p>}</div>
      <div className="perfil-mandos"><Error>{a.error}</Error><div className="fila">{p.mio ? <Link className="boton ancho" to="/mi-cromo">Editar mi cromo</Link> : <>{!p.enAlbum && !p.descartado && usuario && <button className="cuadro alto" aria-label="Ahora no: descartar durante 100 días" onClick={() => a.hacer(async () => { await api.descartar(p.id); await refrescar(); ir('/'); })}><Icono n="equis" /></button>}<button className="boton amarillo ancho" aria-pressed={p.enAlbum} disabled={a.ocupado} onClick={album}>{p.enAlbum ? <><Icono n="ok" />En tu álbum</> : 'Añadir al álbum'}</button>{!p.pausa && <Link className="boton ancho" to="contacto">Contactar</Link>}</>}</div></div></div>
    <div className="hoja perfil-der">
      <PanelTipo p={p} />
      {p.logros.length > 0 && <section><div className="fila"><h2>{p.mio ? 'Mis logros' : 'Sus logros'}</h2><span>{plural(p.logros.length, 'tazo', 'tazos')}</span></div><div className="tablero">{p.logros.map((l) => <TazoGira key={l.id} l={l} c1={p.color1} c2={p.color2} />)}</div></section>}
      {p.stats.length > 0 && <div className="cifras">{p.stats.map((s) => <div key={s.clave}><b>{s.valor}</b>{s.clave}</div>)}</div>}
      {p.bio && <p className="bio">{p.bio}</p>}
      {p.videos.length > 0 && <section><h2>Vídeos</h2><div className="videos">{p.videos.map((v) => <button key={v.id} onClick={() => ponVideo(v)} aria-label={`Ver el vídeo ${v.titulo}`}><span className="mini-video"><video src={api.archivo(v.url) + '#t=0.5'} preload="metadata" muted playsInline tabIndex={-1} /><i>▶</i></span><strong>{v.titulo}</strong>{v.segundos > 0 && <span>{duracion(v.segundos)}</span>}</button>)}</div></section>}
      {p.trayectoria.length > 0 && <section><h2>Trayectoria</h2><ul className="tray">{p.trayectoria.map((t, i) => <li key={i}><span>{t.periodo}</span><span><strong>{t.club}</strong>{t.detalle}</span></li>)}</ul></section>}
      <section><h2>Datos</h2><dl className="datos"><div><dt>Edad</dt><dd>{p.edad} años</dd></div>{p.datos.map((x) => <div key={x.clave}><dt>{x.clave}</dt><dd>{x.valor}</dd></div>)}{(p.ciudad || p.comunidad) && <div><dt>Lugar</dt><dd>{[p.ciudad, p.comunidad].filter((x, i, l) => x && l.indexOf(x) === i).join(', ')}</dd></div>}</dl></section>
      {p.enAlbum && <section><div className="fila"><h2>Tus versiones</h2><span>{p.versiones.length} de 6</span></div><div className="versiones">{TIPOS.map((t) => { const v = p.versiones.find((x) => x.tipo === t.id); return <div key={t.id}>{v ? <Cromo c={{ ...p, pausa: false, tipo: { id: t.id, evento: v.evento, dias: t.id === p.tipo.id ? p.tipo.dias : v.dias } }} /> : <span className="hueco" />}<b>{t.nombre}</b></div>; })}</div><p className="pista">Guardas una por cada tipo de cromo que {p.nombre} tenga mientras está en tu álbum.</p></section>}
    </div></div>{video && <Reproductor v={video} cierra={() => ponVideo(null)} />}
  </article>;
}
export function Contacto() {
  const { id = '' } = useParams(), { api, usuario } = useApp(), sitio = useLocation(), d = useDatos(() => api.perfil(id), [api, id]), a = useAccion(), p = d.datos;
  const [motivo, ponMotivo] = useState<MotivoId>(sitio.state?.motivo ?? 'fichaje'), [propio, ponPropio] = useState<string | null>(null), [nombre, ponNombre] = useState(usuario ? nombreDe(usuario) : ''), [correo, ponCorreo] = useState(usuario?.correo ?? ''), [hecho, ponHecho] = useState(false);
  if (!p) return <><Cabecera t="Contactar" a={`/d/${id}`} /><div className="hoja estrecha">{d.error ? <Fallo error={d.error} otra={d.recargar} /> : <Cargando />}</div></>;
  const texto = propio ?? MOTIVOS.find((m) => m.id === motivo)!.texto(p.nombre);
  const envia = () => { const m = { motivo, nombre, correo, texto }, e = primerError(Mensaje, m); if (e) return a.ponError(e); void a.hacer(async () => { await api.escribir(p.id, m); ponHecho(true); }); };
  return <><Cabecera t={`Escribir a ${p.nombre}`} a={`/d/${id}`} /><div className="hoja estrecha">{hecho ? <div className="vacio"><div className="medio"><Cromo c={p} /></div><h2>Mensaje enviado</h2><p>{p.nombre} te responderá a {correo}.</p><Link className="boton" to="/">Seguir descubriendo</Link></div> :
    <form noValidate onSubmit={(e) => { e.preventDefault(); envia(); }}><div className="fila arriba"><span className="mini grande"><Cromo c={p} /></span><div className="crece"><strong className="nombre">{nombreDe(p)}</strong><p>{nombreDisponibilidad(p.disponibilidad)}</p><p>Un solo mensaje. Te responderá por correo.</p></div></div>
      <div className="opciones cuatro" role="group" aria-label="Motivo">{MOTIVOS.map((m) => <Opcion key={m.id} sel={motivo === m.id} alPulsar={() => ponMotivo(m.id)}>{m.nombre}</Opcion>)}</div>
      <Campo area t="Mensaje" rows={6} maxLength={1000} value={texto} onChange={(e) => ponPropio(e.target.value)} /><Campo t="Tu nombre" autoComplete="name" value={nombre} onChange={(e) => ponNombre(e.target.value)} /><Campo t="Tu correo" type="email" autoComplete="email" placeholder="nombre@club.es" value={correo} onChange={(e) => ponCorreo(e.target.value)} nota={`${p.nombre} lo verá para poder contestarte.`} />
      <Error>{a.error}</Error><button className="boton ancho" disabled={a.ocupado}>{a.ocupado ? 'Enviando…' : 'Enviar mensaje'}</button></form>}</div></>;
}

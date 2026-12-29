import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { nombreTipo, type Cromo as TCromo } from '@apextracker/comun';
import { useMazo } from '@apextracker/comun/react';
import { BotonFiltros } from '../filtros.tsx';
import { Cargando, Cromo, Error, Fallo, Icono, nombreDe, Tazo, Vacio } from '../piezas.tsx';

const UMBRAL = 110;
function Arrastrable({ c, decide, orden }: { c: TCromo; decide: (si: boolean) => void; orden: { si: boolean } | null }) {
  const [x, ponX] = useState(0), [sale, ponSale] = useState(0), [gira, ponGira] = useState(false), ini = useRef<{ x: number; y: number; arrastra: boolean } | null>(null);
  const fuera = (si: boolean) => { if (sale) return; ponSale(si ? 1 : -1); setTimeout(() => decide(si), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260); };
  useEffect(() => { if (orden) fuera(orden.si); }, [orden]);
  const baja = (e: PointerEvent) => { if (e.button) return; ini.current = { x: e.clientX, y: e.clientY, arrastra: false }; e.currentTarget.setPointerCapture(e.pointerId); };
  const mueve = (e: PointerEvent) => { const i = ini.current; if (!i) return; const d = e.clientX - i.x; if (Math.abs(d) > 6) i.arrastra = true; ponX(d); };
  const sube = (e: PointerEvent) => { const i = ini.current; ini.current = null; if (!i) return; const d = e.clientX - i.x; if (Math.abs(d) > UMBRAL) fuera(d > 0); else { ponX(0); if (!i.arrastra && e.type === 'pointerup') ponGira(!gira); } };
  const pos = sale ? sale * 620 : x;
  return <div className="carta" onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} style={{ transform: `translateX(${pos}px) rotate(${pos / 18}deg)`, transition: ini.current ? 'none' : 'transform .26s ease-out' }}>
    <div className={'gira' + (gira ? ' vuelta' : '')}><Cromo c={c} esquina /><Reverso c={c} /></div>
    <span className="sello si" style={{ opacity: Math.min(1, Math.max(0, pos / UMBRAL)) }}>Al álbum</span><span className="sello no" style={{ opacity: Math.min(1, Math.max(0, -pos / UMBRAL)) }}>Ahora no</span>
  </div>;
}
const Reverso = ({ c }: { c: TCromo }) => <div className="reverso-cromo"><strong className="grande">{nombreDe(c)}</strong><b>{c.posicion}, {c.club}</b><span className="nota"><b>{nombreTipo(c.tipo.id)}</b>{c.tipo.evento && <span>{c.tipo.evento}</span>}{c.tipo.detalle && <span>{c.tipo.detalle}</span>}</span>{c.stats.map((s) => <span className="linea" key={s.clave}><span>{s.clave}</span><b>{s.valor}</b></span>)}{c.bio && <span className="linea bio">{c.bio}</span>}</div>;

export function Descubrir() {
  const m = useMazo(), ir = useNavigate(), [orden, ponOrden] = useState<{ si: boolean; id: string } | null>(null), [top, sig] = m.cola;
  const decide = (si: boolean) => { ponOrden(null); m.decide(si); };
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (!top || (e.target as HTMLElement).closest('input,select,textarea,dialog')) return; if (e.key === 'ArrowRight') ponOrden({ si: true, id: top.id }); if (e.key === 'ArrowLeft') ponOrden({ si: false, id: top.id }); };
    addEventListener('keydown', t); return () => removeEventListener('keydown', t);
  }, [top?.id]);
  return <div className="descubrir">
    <header className="cab-roja"><h1>Descubrir</h1><BotonFiltros /></header>
    <Error>{m.aviso}</Error>
    {m.estado === 'error' && !top ? <Fallo error={m.error} otra={m.recargar} /> : m.estado === 'cargando' && !top ? <Cargando /> : !top ? <Vacio t="No quedan cromos en el sobre"><p>Prueba a quitar algún filtro, o recupera a quien dejaste pasar.</p><button className="boton" onClick={m.recargar}>Abrir otro sobre</button><Link className="boton amarillo" to="/descartados">Ver descartados</Link></Vacio> :
      <div className="mesa"><div className="sobre"><div className="mazo">{sig && <div className="detras"><Cromo c={sig} /></div>}<Arrastrable key={top.id} c={top} decide={decide} orden={orden?.id === top.id ? orden : null} /></div>
        <p className="oculto" aria-live="polite">{nombreDe(top)}, {top.deporte}. {nombreTipo(top.tipo.id)}.</p>
        <div className="tazos-sobre">{top.tazos.map((l) => <span key={l.id}><Tazo l={l} c1={top.color1} c2={top.color2} /><b>{l.titulo}</b></span>)}</div>
        <div className="mandos"><button className="cuadro rojo" aria-label="Deshacer el último" disabled={!m.ultimo} onClick={m.deshace}><Icono n="deshacer" /></button><button className="boton blanco" onClick={() => ponOrden({ si: false, id: top.id })}><Icono n="equis" />Ahora no</button><button className="boton" onClick={() => ponOrden({ si: true, id: top.id })}><Icono n="ok" />Al álbum</button><button className="cuadro rojo" aria-label="Ver el perfil completo" onClick={() => ir(`/d/${top.id}`)}><Icono n="ficha" /></button></div></div>
        <aside className="lado"><h2>{nombreDe(top)}</h2><p className="fuerte">{top.deporte}, {top.posicion}</p><p>{top.club}. {top.edad} años</p>{top.lema && <p className="lema">{top.lema}</p>}{top.bio && <p>{top.bio}</p>}<div className="cifras">{top.stats.map((s) => <div key={s.clave}><b>{s.valor}</b>{s.clave}</div>)}</div><Link className="boton amarillo" to={`/d/${top.id}`}>Ver su perfil</Link><p className="pista">También puedes usar las flechas izquierda y derecha del teclado.</p></aside></div>}
  </div>;
}

import { memo, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { COLORES, colorMetal, cromoSvg, tazoSvg, type Cromo as TCromo, type DatosCromo, type DatosTazo, type Opciones } from '@apextracker/comun';
import { useApp } from '@apextracker/comun/react';

const TRAZOS = {
  atras: 'M15 18l-6-6 6-6', sigue: 'M9 6l6 6-6 6', equis: 'M6 6l12 12M18 6L6 18', lupa: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-4-4', ok: 'M5 12l5 5 9-10', mas: 'M12 5v14M5 12h14', deshacer: 'M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',
  filtro: 'M4 7h16M7 12h10M10 17h4', enviar: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', mazo: 'M8 4h11v14H8zM8 7H5v14h11v-3', album: 'M5 4h14v16H5zM9 4v16M12 9h4', persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-7 8-7s7 2 8 7', papelera: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', ficha: 'M5 4h14v16H5zM9 9h6M9 13h6',
} as const;
export type NombreIcono = keyof typeof TRAZOS;
export const Icono = ({ n, t = 22 }: { n: NombreIcono; t?: number }) => <svg className="ico" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRAZOS[n]} /></svg>;

/** El SVG sale del paquete común, que escapa todo texto escrito por personas. */
export const Cromo = memo(function Cromo({ c, gris, ...op }: { c: DatosCromo & { pausa?: boolean }; gris?: boolean } & Opciones) {
  const { api } = useApp();
  return <span className={'cromo' + (gris || c.pausa ? ' gris' : '')} aria-hidden="true" dangerouslySetInnerHTML={{ __html: cromoSvg(c, { foto: api.archivo, ...op }) }} />;
});
export const Tazo = memo(({ l, c1, c2 }: { l: DatosTazo & { id?: string }; c1: string; c2: string }) => <span className="tazo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: tazoSvg(l, c1, c2) }} />);
/** Tazo que se da la vuelta para leer el detalle. */
export function TazoGira({ l, c1, c2 }: { l: DatosTazo & { id: string; detalle: string }; c1: string; c2: string }) {
  const [v, pon] = useState(false);
  return <button className="tazo-boton" aria-pressed={v} aria-label={`${l.titulo}, ${l.anio}${v && l.detalle ? '. ' + l.detalle : ''}`} onClick={() => pon(!v)}>
    <span className={'gira' + (v ? ' vuelta' : '')}><Tazo l={l} c1={c1} c2={c2} /><span className="reverso" style={{ borderColor: colorMetal(l.metal) }}>{l.detalle || l.anio}</span></span><strong>{l.titulo}</strong></button>;
}
export const nombreDe = (c: { nombre: string; apellidos: string }) => `${c.nombre} ${c.apellidos}`;
export const EnlaceCromo = ({ c, pie, ...op }: { c: TCromo; pie?: ReactNode; gris?: boolean } & Opciones) => <Link className="enlace-cromo" to={`/d/${c.id}`} aria-label={`Ver el perfil de ${nombreDe(c)}`}><Cromo c={c} {...op} />{pie}</Link>;

export function Cabecera({ t, a, children }: { t: ReactNode; a?: string; children?: ReactNode }) {
  const ir = useNavigate();
  return <header className="cab"><button className="cuadro" aria-label="Volver" onClick={() => (a ? ir(a) : history.length > 1 ? ir(-1) : ir('/'))}><Icono n="atras" /></button><h1>{t}</h1>{children}</header>;
}
export function Campo({ t, nota, area, ...p }: { t: string; nota?: string; area?: boolean; rows?: number } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <div className="campo"><label htmlFor={id}>{t}</label>{area ? <textarea id={id} rows={p.rows ?? 4} {...(p as object)} /> : <input id={id} aria-describedby={nota ? id + 'n' : undefined} {...p} />}{nota && <small id={id + 'n'}>{nota}</small>}</div>;
}
export function Lista({ t, valor, pon, op, vacio }: { t: string; valor: string; pon: (v: string) => void; op: readonly (string | readonly [string, string])[]; vacio?: string }) {
  const id = useId();
  return <div className="campo"><label htmlFor={id}>{t}</label><select id={id} value={valor} onChange={(e) => pon(e.target.value)}>{vacio !== undefined && <option value="">{vacio}</option>}{op.map((o) => { const [v, n] = typeof o === 'string' ? [o, o] : o; return <option key={v} value={v}>{n}</option>; })}</select></div>;
}
export const Opcion = ({ sel, alPulsar, children, nombre }: { sel: boolean; alPulsar: () => void; children: ReactNode; nombre?: string }) => <button type="button" className="opcion" aria-pressed={sel} aria-label={nombre} onClick={alPulsar}>{children}</button>;
export const Error = ({ children }: { children?: string }) => (children ? <p className="error" role="alert">{children}</p> : null);
export const Cargando = () => <p className="cargando" role="status">Cargando…</p>;
export function Vacio({ t, children }: { t: string; children: ReactNode }) { return <div className="vacio"><h2>{t}</h2>{children}</div>; }
export const Fallo = ({ error, otra }: { error: string; otra: () => void }) => <Vacio t="No se ha podido cargar"><p>{error}</p><button className="boton" onClick={otra}>Reintentar</button></Vacio>;
export const Colores = ({ c1, pon }: { c1: string; pon: (c1: string, c2: string) => void }) => <div className="colores" role="group" aria-label="Color">{COLORES.map((c) => <button type="button" key={c.c1} aria-label={c.nombre} aria-pressed={c1 === c.c1} style={{ background: c.c1, color: c.c2 }} onClick={() => pon(c.c1, c.c2)}>{c1 === c.c1 && <Icono n="ok" />}</button>)}</div>;

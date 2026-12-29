import { useEffect, useRef, useState } from 'react';
import { COMUNIDADES, cuentaFiltros, DEPORTES, DISPONIBILIDAD, SIN_FILTROS, TIPOS, type Filtros } from '@apextracker/comun';
import { useApp } from '@apextracker/comun/react';
import { Icono, Lista, Opcion } from './piezas.tsx';

const cambia = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
/** Botón y panel de filtros. Descubrir y Buscar comparten los mismos filtros. */
export function BotonFiltros() {
  const { filtros, ponFiltros } = useApp(), [abierto, abre] = useState(false), [f, pon] = useState<Filtros>(filtros), ref = useRef<HTMLDialogElement>(null), n = cuentaFiltros(filtros);
  useEffect(() => { if (abierto) { pon(filtros); ref.current?.showModal(); } }, [abierto]);
  const cierra = () => { ref.current?.close(); abre(false); };
  return <>
    <button className="boton amarillo chico" onClick={() => abre(true)}><Icono n="filtro" t={20} />Filtros{n > 0 && ` · ${n}`}</button>
    {abierto && <dialog ref={ref} className="panel" aria-label="Filtros" onClose={() => abre(false)} onClick={(e) => e.target === ref.current && cierra()}><div className="panel-dentro">
      <div className="fila"><h2>Filtros</h2><button className="texto" onClick={() => pon(SIN_FILTROS)}>Quitar todos</button></div>
      <h3>Tipo de cromo</h3><div className="opciones">{TIPOS.map((t) => <Opcion key={t.id} sel={f.tipos.includes(t.id)} alPulsar={() => pon({ ...f, tipos: cambia(f.tipos, t.id) })}>{t.nombre}</Opcion>)}</div>
      <h3>Disponibilidad</h3><div className="opciones">{DISPONIBILIDAD.map((d) => <Opcion key={d.id} sel={f.disponibilidad.includes(d.id)} alPulsar={() => pon({ ...f, disponibilidad: cambia(f.disponibilidad, d.id) })}>{d.nombre}</Opcion>)}</div>
      <h3>Deporte</h3><div className="opciones deportes">{DEPORTES.map((d) => <Opcion key={d} sel={f.deportes.includes(d)} alPulsar={() => pon({ ...f, deportes: cambia(f.deportes, d) })}>{d}</Opcion>)}</div>
      <div className="dos"><label className="campo">{f.edadMax >= 50 ? 'Cualquier edad' : `Hasta ${f.edadMax} años`}<input type="range" min="16" max="50" value={Math.min(50, f.edadMax)} onChange={(e) => pon({ ...f, edadMax: +e.target.value >= 50 ? 99 : +e.target.value })} /></label><Lista t="Comunidad" valor={f.comunidad} pon={(comunidad) => pon({ ...f, comunidad })} op={COMUNIDADES} vacio="Todas" /></div>
      <button className="boton ancho" onClick={() => { ponFiltros(f); cierra(); }}>Aplicar filtros</button>
    </div></dialog>}
  </>;
}

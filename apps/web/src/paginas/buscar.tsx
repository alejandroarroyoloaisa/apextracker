import { useDeferredValue, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { nombreTipo, plural, SIN_FILTROS, type Cromo as TCromo, type Orden } from '@apextracker/comun';
import { useAccion, useApp, useDatos } from '@apextracker/comun/react';
import { BotonFiltros } from '../filtros.tsx';
import { Cargando, Cromo, Error, Fallo, Icono, nombreDe, Vacio } from '../piezas.tsx';

export function Buscar() {
  const { api, usuario, filtros, ponFiltros, refrescar } = useApp(), [par, ponPar] = useSearchParams(), [q, ponQ] = useState(par.get('q') ?? ''), [orden, ponOrden] = useState<Orden>('apellido'), texto = useDeferredValue(q), [espera, ponEspera] = useState(texto), a = useAccion();
  useEffect(() => { const t = setTimeout(() => { ponEspera(texto); ponPar(texto ? { q: texto } : {}, { replace: true }); }, 220); return () => clearTimeout(t); }, [texto]);
  const d = useDatos(() => api.buscar(filtros, espera, orden), [api, filtros, espera, orden]);
  const alterna = (c: TCromo) => a.hacer(async () => { await (c.enAlbum ? api.quitar(c.id) : api.guardar(c.id)); d.ponDatos((x) => x && { ...x, elementos: x.elementos.map((e) => (e.id === c.id ? { ...e, enAlbum: !c.enAlbum } : e)) }); await refrescar(); });
  const mas = () => a.hacer(async () => { const p = await api.buscar(filtros, espera, orden, d.datos!.elementos.length); d.ponDatos((x) => x && { total: p.total, elementos: [...x.elementos, ...p.elementos.filter((e) => !x.elementos.some((y) => y.id === e.id))] }); });
  return <div>
    <header className="cab-roja buscar"><h1>Buscar</h1><div className="fila"><label className="buscador"><Icono n="lupa" t={20} /><input type="search" aria-label="Buscar por nombre o club" placeholder="Nombre o club" value={q} onChange={(e) => ponQ(e.target.value)} /></label><BotonFiltros /></div>
      <div className="fila"><b role="status">{d.datos ? plural(d.datos.total, 'deportista', 'deportistas') : ' '}</b><label>Orden <select value={orden} onChange={(e) => ponOrden(e.target.value as Orden)}><option value="apellido">Apellido</option><option value="deporte">Deporte</option><option value="joven">Más jóvenes</option></select></label></div></header>
    <div className="hoja"><Error>{a.error}</Error>{d.error ? <Fallo error={d.error} otra={d.recargar} /> : !d.datos ? <Cargando /> : !d.datos.total ? <Vacio t="Nadie con esos datos"><p>Revisa cómo se escribe o quita algún filtro.</p><button className="boton" onClick={() => { ponQ(''); ponFiltros(SIN_FILTROS); }}>Borrar búsqueda</button></Vacio> :
      <ul className="resultados">{d.datos.elementos.map((c) => <li key={c.id}><Link to={`/d/${c.id}`}><span className="mini"><Cromo c={c} /></span><span className="textos"><strong>{nombreDe(c)}</strong><span>{c.deporte}, {c.edad} años</span><span>{c.club}</span><span>{nombreTipo(c.tipo.id)}</span></span></Link>{usuario && <button className="cuadro suave" aria-pressed={c.enAlbum} aria-label={`${c.enAlbum ? 'Quitar del álbum' : 'Guardar en el álbum'} a ${nombreDe(c)}`} onClick={() => alterna(c)}><Icono n={c.enAlbum ? 'ok' : 'mas'} /></button>}</li>)}</ul>}
      {d.datos && d.datos.elementos.length < d.datos.total && <button className="boton amarillo" disabled={a.ocupado} onClick={mas}>Ver más</button>}</div>
  </div>;
}

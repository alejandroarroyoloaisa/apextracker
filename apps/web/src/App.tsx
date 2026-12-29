import { useEffect, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import { useApp } from '@apextracker/comun/react';
import { Icono, type NombreIcono } from './piezas.tsx';
import { Album, Compartir, Descartados, EnvioAbierto, Recibidos } from './paginas/coleccion.tsx';
import { Alta, MiCromo, MisLogros, MiTipo, NuevoLogro } from './paginas/deportista.tsx';
import { Buscar } from './paginas/buscar.tsx';
import { Cuenta, Datos, Entrar, Portada, Recuperar, Registro } from './paginas/cuenta.tsx';
import { Descubrir } from './paginas/descubrir.tsx';
import { Contacto, Perfil } from './paginas/perfil.tsx';

function Marco() {
  const { usuario } = useApp(), sitio = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [sitio.pathname]);
  const enlaces: [string, string, NombreIcono][] = usuario
    ? [['/', 'Descubrir', 'mazo'], ['/album', `Álbum · ${usuario.album}`, 'album'], ['/buscar', 'Buscar', 'lupa'], ['/cuenta', 'Cuenta', 'persona']]
    : [['/', 'Inicio', 'mazo'], ['/buscar', 'Buscar', 'lupa'], ['/entrar', 'Entrar', 'persona']];
  return <>
    <a className="salto" href="#contenido">Ir al contenido</a>
    <nav className="nav" aria-label="Secciones"><NavLink to="/" className="marca">ApexTracker</NavLink><div className="nav-enlaces">{enlaces.map(([a, t, i]) =>
      <NavLink key={a} to={a} end={a === '/'}><Icono n={i} t={22} /><span>{t}</span>{a === '/cuenta' && usuario!.recibidos > 0 && <i className="aviso" role="img" aria-label={`${usuario!.recibidos} álbumes sin abrir`}>{usuario!.recibidos}</i>}</NavLink>)}</div></nav>
    <main id="contenido"><Outlet /></main>
  </>;
}
function Dentro({ children }: { children: ReactNode }) {
  const { usuario } = useApp(), sitio = useLocation();
  return usuario ? children : <Navigate to="/entrar" replace state={{ a: sitio.pathname }} />;
}
const dentro = (e: ReactNode) => <Dentro>{e}</Dentro>;
function ConCromo({ children }: { children: ReactNode }) { return useApp().usuario?.esDeportista ? children : <Navigate to="/mi-cromo/crear" replace />; }
const conCromo = (e: ReactNode) => dentro(<ConCromo>{e}</ConCromo>);

export function App() {
  const { listo, usuario } = useApp();
  if (!listo) return null;
  return <Routes><Route element={<Marco />}>
    <Route index element={usuario ? <Descubrir /> : <Portada />} />
    <Route path="buscar" element={<Buscar />} />
    <Route path="d/:id" element={<Perfil />} /><Route path="d/:id/contacto" element={<Contacto />} />
    <Route path="c/:id" element={<EnvioAbierto />} />
    <Route path="entrar" element={<Entrar />} /><Route path="registro" element={<Registro />} /><Route path="recuperar" element={<Recuperar />} />
    <Route path="album" element={dentro(<Album />)} /><Route path="compartir" element={dentro(<Compartir />)} /><Route path="recibidos" element={dentro(<Recibidos />)} /><Route path="descartados" element={dentro(<Descartados />)} />
    <Route path="cuenta" element={dentro(<Cuenta />)} /><Route path="datos" element={dentro(<Datos />)} />
    <Route path="mi-cromo/crear" element={dentro(<Alta />)} /><Route path="mi-cromo" element={conCromo(<MiCromo />)} /><Route path="mi-cromo/tipo" element={conCromo(<MiTipo />)} />
    <Route path="mi-cromo/logros" element={conCromo(<MisLogros />)} /><Route path="mi-cromo/logros/nuevo" element={conCromo(<NuevoLogro />)} />
    <Route path="*" element={<div className="hoja estrecha"><h1>Esta página no existe</h1><p>Puede que el enlace esté incompleto.</p></div>} />
  </Route></Routes>;
}

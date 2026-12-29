import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorApi, SIN_FILTROS, type Api } from './api.ts';
import type { RegistroDatos } from './esquemas.ts';
import type { Cromo, Filtros, Usuario } from './tipos.ts';

/** Dónde guarda cada cliente el token. La web no lo necesita: usa una cookie HttpOnly. */
export interface Almacen { lee(): Promise<string | null>; guarda(t: string | null): Promise<void> }

interface Contexto {
  api: Api; usuario: Usuario | null; listo: boolean;
  entrar(c: { correo: string; clave: string }): Promise<void>; registrar(c: RegistroDatos): Promise<void>; salir(): Promise<void>;
  refrescar(): Promise<void>; olvidar(): Promise<void>; tocados: string[]; toca(id: string): void; filtros: Filtros; ponFiltros(f: Filtros): void;
}
const Ctx = createContext<Contexto | null>(null);
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error('Falta ProveedorApp'); return c; };
export const mensajeError = (e: unknown) => (e instanceof ErrorApi ? e.message : 'Algo ha fallado. Vuelve a intentarlo.');

export function ProveedorApp({ api, almacen, children }: { api: Api; almacen?: Almacen; children: ReactNode }) {
  const [usuario, ponUsuario] = useState<Usuario | null>(null), [listo, ponListo] = useState(false), [filtros, ponFiltros] = useState(SIN_FILTROS), [tocados, ponTocados] = useState<string[]>([]);
  const olvidar = useCallback(async () => { api.ponToken(null); await almacen?.guarda(null); ponUsuario(null); ponFiltros(SIN_FILTROS); }, [api, almacen]);
  const refrescar = useCallback(async () => {
    try { ponUsuario(await api.yo()); } catch (e) { if (e instanceof ErrorApi && e.estado === 401) await olvidar(); }
  }, [api, olvidar]);
  useEffect(() => { (async () => { const t = await almacen?.lee(); if (t) api.ponToken(t); if (t || !almacen) await refrescar(); ponListo(true); })(); }, [api, almacen, refrescar]);
  const abre = async (s: { usuario: Usuario; token?: string }) => { if (s.token) { api.ponToken(s.token); await almacen?.guarda(s.token); } ponUsuario(s.usuario); };
  return createElement(Ctx.Provider, { value: {
    api, usuario, listo, filtros, ponFiltros, refrescar, olvidar, tocados, toca: (id) => ponTocados((t) => [...t.filter((x) => x !== id), id]),
    entrar: async (c) => abre(await api.entrar(c)), registrar: async (c) => abre(await api.registrar(c)),
    salir: async () => { await api.salir().catch(() => null); await olvidar(); },
  } }, children);
}

/** Carga datos y los vuelve a pedir cuando cambian las dependencias. Descarta las respuestas que llegan tarde. */
export function useDatos<T>(carga: () => Promise<T>, deps: readonly unknown[]) {
  const [datos, ponDatos] = useState<T | null>(null), [error, ponError] = useState(''), [cargando, ponCargando] = useState(true), turno = useRef(0);
  const recargar = useCallback(async () => {
    const mio = ++turno.current; ponCargando(true); ponError('');
    try { const d = await carga(); if (mio === turno.current) ponDatos(d); }
    catch (e) { if (mio === turno.current) ponError(mensajeError(e)); }
    finally { if (mio === turno.current) ponCargando(false); }
  }, deps);
  useEffect(() => { void recargar(); return () => { turno.current++; }; }, [recargar]);
  return { datos, ponDatos, error, cargando, recargar };
}

/** Ejecuta una acción del usuario mostrando que está en marcha y recogiendo su error. */
export function useAccion() {
  const [ocupado, ponOcupado] = useState(false), [error, ponError] = useState(''), enMarcha = useRef(false);
  const hacer = useCallback(async (f: () => Promise<unknown>) => {
    if (enMarcha.current) return false;
    enMarcha.current = true; ponOcupado(true); ponError('');
    try { await f(); return true; } catch (e) { ponError(mensajeError(e)); return false; }
    finally { enMarcha.current = false; ponOcupado(false); }
  }, []);
  return { ocupado, error, ponError, hacer };
}

/** El sobre de Descubrir: cola de cromos que se rellena sola, decisiones y deshacer. */
export function useMazo() {
  const { api, filtros, refrescar, tocados } = useApp();
  const [cola, ponCola] = useState<Cromo[]>([]), [estado, ponEstado] = useState<'cargando' | 'listo' | 'error'>('cargando'), [error, ponError] = useState(''), [aviso, ponAviso] = useState('');
  const [ultimo, ponUltimo] = useState<{ cromo: Cromo; si: boolean } | null>(null);
  const colaRef = useRef<Cromo[]>([]), turno = useRef(0), pidiendo = useRef(false), agotado = useRef(false), pendientes = useRef<Promise<unknown>>(Promise.resolve());
  const pon = (c: Cromo[]) => { colaRef.current = c; ponCola(c); };
  const rellena = useCallback(async (reinicia: boolean) => {
    if (pidiendo.current && !reinicia) return;
    const mio = ++turno.current; pidiendo.current = true;
    if (reinicia) { agotado.current = false; pon([]); ponEstado('cargando'); }
    try {
      await pendientes.current; // las decisiones ya tomadas deben estar guardadas antes de pedir más
      const nuevos = await api.descubrir(filtros, colaRef.current.map((c) => c.id));
      if (mio !== turno.current) return;
      const ya = new Set(colaRef.current.map((c) => c.id)); agotado.current = nuevos.length === 0;
      pon(colaRef.current.concat(nuevos.filter((c) => !ya.has(c.id)))); ponEstado('listo'); ponError('');
    } catch (e) { if (mio === turno.current) { ponError(mensajeError(e)); ponEstado('error'); } }
    finally { if (mio === turno.current) pidiendo.current = false; }
  }, [api, filtros]);
  useEffect(() => { ponUltimo(null); void rellena(true); return () => { turno.current++; }; }, [rellena]);
  // Un cromo guardado o descartado desde su perfil también sale del sobre.
  useEffect(() => { if (tocados.length) pon(colaRef.current.filter((c) => !tocados.includes(c.id))); }, [tocados]);
  /** Encola la petición: así un deshacer nunca adelanta a la decisión que deshace. */
  const envia = (f: () => Promise<unknown>) => {
    const p = pendientes.current.then(f); pendientes.current = p.catch(() => null);
    p.then(() => refrescar()).catch((e) => { ponUltimo(null); ponAviso(`No se ha guardado tu última decisión. ${mensajeError(e)}`); void rellena(true); });
  };
  const decide = (si: boolean) => {
    const [c, ...resto] = colaRef.current; if (!c) return;
    ponAviso(''); pon(resto); ponUltimo({ cromo: c, si }); envia(() => (si ? api.guardar(c.id) : api.descartar(c.id)));
    if (resto.length < 4 && !agotado.current) void rellena(false);
  };
  const deshace = () => {
    if (!ultimo) return; const { cromo, si } = ultimo;
    ponUltimo(null); pon([cromo, ...colaRef.current.filter((c) => c.id !== cromo.id)]); envia(() => (si ? api.quitar(cromo.id) : api.recuperar([cromo.id])));
  };
  return { cola, estado, error, aviso, ultimo, decide, deshace, recargar: () => rellena(true), quita: (id: string) => pon(colaRef.current.filter((c) => c.id !== id)) };
}

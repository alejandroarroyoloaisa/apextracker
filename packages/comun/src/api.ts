import type { AltaDatos, CambioCromoDatos, CambioDatosDatos, CambioTipoDatos, LogroDatos, RegistroDatos } from './esquemas.ts';
import type { Cromo, Descarte, Envio, EnvioAbierto, Filtros, Logro, MensajeNuevo, MiPerfil, Orden, Pagina, Perfil, Usuario, Video } from './tipos.ts';

export class ErrorApi extends Error {
  estado: number;
  constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado; }
}
export const SIN_FILTROS: Filtros = { deportes: [], disponibilidad: [], tipos: [], comunidad: '', edadMax: 99 };
export const cuentaFiltros = (f: Filtros) => f.deportes.length + f.disponibilidad.length + f.tipos.length + (f.comunidad ? 1 : 0) + (f.edadMax < 99 ? 1 : 0);
const consulta = (o: Record<string, unknown>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) { const t = Array.isArray(v) ? v.join(',') : String(v ?? ''); if (t) q.set(k, t); }
  const t = q.toString(); return t ? '?' + t : '';
};

/** Las subidas van por XMLHttpRequest: en el móvil envía el archivo desde el disco, sin cargarlo entero en memoria. */
const sube = (url: string, cabeceras: Record<string, string>, cuerpo: FormData) => new Promise<{ status: number; ok: boolean; json: () => Promise<any> }>((ok, mal) => {
  const x = new XMLHttpRequest();
  x.open('POST', url); x.withCredentials = true;
  for (const [k, v] of Object.entries(cabeceras)) x.setRequestHeader(k, v);
  x.onload = () => ok({ status: x.status, ok: x.status >= 200 && x.status < 300, json: async () => JSON.parse(x.responseText) });
  x.onerror = x.ontimeout = () => mal(new Error('red'));
  x.send(cuerpo);
});

/** Cliente único de la API. La web se identifica con una cookie; la app, con un token guardado en el dispositivo. */
export function crearApi(base: string, cliente: 'web' | 'movil') {
  let token: string | null = null;
  async function pide<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
    const cabeceras: Record<string, string> = { 'x-cliente': cliente, ...(token ? { authorization: `Bearer ${token}` } : {}) };
    let r: { status: number; ok: boolean; json: () => Promise<any> };
    try {
      if (typeof FormData !== 'undefined' && cuerpo instanceof FormData) r = await sube(base + ruta, cabeceras, cuerpo);
      else r = await fetch(base + ruta, { method: metodo, credentials: cliente === 'web' ? 'include' : 'omit', headers: cuerpo === undefined ? cabeceras : { ...cabeceras, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    } catch { throw new ErrorApi(0, 'No hay conexión con ApexTracker. Revisa tu red y vuelve a intentarlo.'); }
    const datos = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) throw new ErrorApi(r.status, datos?.error ?? (r.status === 502 || r.status === 503 ? 'El servidor está arrancando. Vuelve a intentarlo en un minuto.' : 'Algo ha fallado. Vuelve a intentarlo.'));
    // Un alojamiento que está despertando puede contestar con su propia página en vez de con la API.
    if (datos === null && r.status !== 204) throw new ErrorApi(503, 'El servidor está arrancando. Vuelve a intentarlo en un minuto.');
    return datos as T;
  }
  const g = <T>(r: string) => pide<T>('GET', r), p = <T>(r: string, c?: unknown) => pide<T>('POST', r, c), u = <T>(r: string, c?: unknown) => pide<T>('PUT', r, c), d = <T>(r: string, c?: unknown) => pide<T>('DELETE', r, c);
  type Sesion = { usuario: Usuario; token?: string };
  return {
    base,
    ponToken: (t: string | null) => { token = t; },
    archivo: (ruta: string) => (/^https?:/.test(ruta) ? ruta : base + ruta),
    registrar: (c: RegistroDatos) => p<Sesion>('/cuentas', c),
    entrar: (c: { correo: string; clave: string }) => p<Sesion>('/sesiones', c),
    salir: () => d<null>('/sesiones/actual'),
    yo: () => g<Usuario>('/yo'),
    cambiaDatos: (c: CambioDatosDatos) => u<Usuario>('/yo', c),
    cambiaClave: (c: { actual: string; nueva: string }) => u<null>('/yo/clave', c),
    borraCuenta: (clave: string) => d<null>('/yo', { clave }),
    pideCodigo: (correo: string) => p<null>('/claves/codigo', { correo }),
    claveNueva: (c: { correo: string; codigo: string; clave: string }) => u<null>('/claves', c),
    descubrir: (f: Filtros, excluir: string[]) => g<Cromo[]>('/descubrir' + consulta({ ...f, excluir })),
    buscar: (f: Filtros, q: string, orden: Orden, desde = 0) => g<Pagina<Cromo>>('/deportistas' + consulta({ ...f, q, orden, desde })),
    perfil: (id: string) => g<Perfil>(`/deportistas/${id}`),
    escribir: (id: string, m: MensajeNuevo) => p<null>(`/deportistas/${id}/mensajes`, m),
    album: () => g<Cromo[]>('/album'),
    guardar: (id: string) => u<null>(`/album/${id}`),
    quitar: (id: string) => d<null>(`/album/${id}`),
    descartes: () => g<Descarte[]>('/descartes'),
    descartar: (id: string) => u<null>(`/descartes/${id}`),
    recuperar: (ids: string[]) => d<null>('/descartes', { ids }),
    compartir: (ids: string[], para: string) => p<{ id: string; enlace: string; para: string | null }>('/envios', { ids, para }),
    recibidos: () => g<Envio[]>('/envios'),
    envio: (id: string) => g<EnvioAbierto>(`/envios/${id}`),
    alta: (c: AltaDatos) => p<MiPerfil>('/mi-cromo', c),
    miCromo: () => g<MiPerfil>('/mi-cromo'),
    guardaCromo: (c: CambioCromoDatos) => u<MiPerfil>('/mi-cromo', c),
    visibilidad: (visible: boolean) => u<null>('/mi-cromo/visibilidad', { visible }),
    guardaTipo: (c: CambioTipoDatos) => u<MiPerfil>('/mi-cromo/tipo', c),
    subeFoto: (f: FormData) => p<{ foto: string }>('/mi-cromo/foto', f),
    quitaFoto: () => d<null>('/mi-cromo/foto'),
    subeVideo: (f: FormData) => p<Video>('/mi-cromo/videos', f),
    borraVideo: (id: string) => d<null>(`/mi-cromo/videos/${id}`),
    creaLogro: (c: LogroDatos) => p<Logro>('/mi-cromo/logros', c),
    borraLogro: (id: string) => d<null>(`/mi-cromo/logros/${id}`),
    destacados: (ids: string[]) => u<null>('/mi-cromo/logros/destacados', { ids }),
  };
}
export type Api = ReturnType<typeof crearApi>;

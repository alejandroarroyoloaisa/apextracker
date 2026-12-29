import type { DibujoId, DisponibilidadId, MetalId, MotivoId, TipoId } from './catalogos.ts';
import type { Avatar } from './retrato.ts';

export interface Usuario { id: string; nombre: string; apellidos: string; usuario: string; correo: string; esDeportista: boolean; visible: boolean; album: number; descartados: number; recibidos: number }
export interface Logro { id: string; titulo: string; anio: number; metal: MetalId; dibujo: DibujoId; detalle: string; destacado: boolean }
export interface TipoCromo { id: TipoId; evento: string; detalle: string; dias: number | null }
export interface Par { clave: string; valor: string }
export interface Etapa { periodo: string; club: string; detalle: string }
export interface Video { id: string; titulo: string; url: string; portada: string | null; segundos: number }
/** Lo justo para dibujar un cromo y sus tazos. */
export interface Cromo {
  id: string; cod: string; nombre: string; apellidos: string; deporte: string; posicion: string; club: string; comunidad: string;
  edad: number; dorsal: string; color1: string; color2: string; foto: string | null; avatar: Avatar; lema: string; bio: string;
  disponibilidad: DisponibilidadId; pausa: boolean; tipo: TipoCromo; tazos: Logro[]; stats: Par[]; enAlbum: boolean;
}
export interface Version { tipo: TipoId; evento: string; detalle: string; dias: number | null; obtenida: string }
export interface Perfil extends Cromo { ciudad: string; datos: Par[]; trayectoria: Etapa[]; videos: Video[]; logros: Logro[]; versiones: Version[]; mio: boolean; descartado: boolean }
export interface MiPerfil extends Perfil { nacimiento: string; visible: boolean; declarado: { tipo: TipoId; evento: string; detalle: string; inicio: string | null; fin: string | null } }
export interface Descarte { cromo: Cromo; dias: number }
export interface Pagina<T> { total: number; elementos: T[] }
export interface Envio { id: string; de: { nombre: string; usuario: string }; creado: string; visto: boolean; total: number }
export interface EnvioAbierto { id: string; de: { nombre: string; usuario: string }; creado: string; cromos: Cromo[] }
export interface Filtros { deportes: string[]; disponibilidad: DisponibilidadId[]; tipos: TipoId[]; comunidad: string; edadMax: number }
export type Orden = 'apellido' | 'deporte' | 'joven';
export interface MensajeNuevo { motivo: MotivoId; nombre: string; correo: string; texto: string }

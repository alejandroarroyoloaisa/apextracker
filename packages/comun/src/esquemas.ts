import { z } from 'zod';
import { DEPORTES, COMUNIDADES, DIBUJO_IDS, DISPONIBILIDAD_IDS, METAL_IDS, MOTIVO_IDS, TIPO_IDS } from './catalogos.ts';

const texto = (campo: string, max: number, min = 1) => z.string({ error: `${campo}: falta el dato.` }).trim().min(min, min === 1 ? `${campo}: falta el dato.` : `${campo}: escribe al menos ${min} caracteres.`).max(max, `${campo}: como mucho ${max} caracteres.`);
const opcional = (campo: string, max: number) => z.string().trim().max(max, `${campo}: como mucho ${max} caracteres.`).default('');
const correo = z.string({ error: 'Escribe tu correo.' }).trim().toLowerCase().pipe(z.email('Escribe un correo válido.')).pipe(z.string().max(120));
const clave = z.string({ error: 'Escribe una contraseña.' }).min(8, 'La contraseña necesita al menos 8 caracteres.').max(100);
const usuario = z.string({ error: 'Elige un usuario.' }).trim().toLowerCase().transform((u) => u.replace(/^@/, '')).pipe(z.string().regex(/^[a-z0-9_.]{3,20}$/, 'El usuario lleva de 3 a 20 letras, números, puntos o guiones bajos.'));
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color no válido.');
const fecha = z.iso.date('Fecha no válida.');

export const Registro = z.object({ nombre: texto('Nombre', 40), apellidos: texto('Apellidos', 60), usuario, correo, clave });
export const Entrada = z.object({ correo, clave: z.string().min(1, 'Escribe tu contraseña.').max(100) });
export const CambioDatos = z.object({ nombre: texto('Nombre', 40), apellidos: texto('Apellidos', 60), usuario, correo, claveActual: z.string().max(100).optional() });
export const CambioClave = z.object({ actual: z.string().min(1, 'Escribe tu contraseña actual.').max(100), nueva: clave });
export const PideCodigo = z.object({ correo });
export const ClaveNueva = z.object({ correo, codigo: z.string().trim().regex(/^\d{6}$/, 'El código tiene 6 cifras.'), clave });
export const BorraCuenta = z.object({ clave: z.string().min(1, 'Escribe tu contraseña para confirmar.').max(100) });

export const AvatarEsquema = z.object({
  piel: z.enum(['a', 'b', 'c', 'd']), pelo: color, corte: z.enum(['coleta', 'corto', 'afro', 'melena', 'mono', 'lado', 'rapado', 'bob', 'rizos', 'trenza', 'hiyab', 'gorro', 'casco', 'melé']),
  cuerpo: z.enum(['a', 'b']), dib: z.string().max(12), cuello: z.string().max(12), tela: color.optional(), barba: z.string().max(12).optional(), boca: z.string().max(12).optional(), ceja: color.optional(), gafas: z.boolean().optional(), cinta: color.optional(),
});
const base = {
  deporte: z.enum(DEPORTES, 'Elige un deporte.'), posicion: texto('Posición o prueba', 40), club: texto('Club o equipo', 50),
  dorsal: z.string().trim().regex(/^\d{1,3}$/, 'El dorsal lleva de 1 a 3 cifras.'),
  nacimiento: fecha.refine((f) => f > '1930-01-01' && f <= new Date(Date.now() - 16 * 365.25 * 864e5).toISOString().slice(0, 10), 'Hay que tener 16 años para crear un cromo.'),
};
export const AltaDeportista = z.object({ ...base, avatar: AvatarEsquema });
const par = z.object({ clave: texto('Nombre del dato', 24), valor: texto('Dato', 24) });
export const CambioCromo = z.object({
  ...base, avatar: AvatarEsquema, color1: color, color2: color, lema: opcional('Tu frase', 40), bio: opcional('Sobre ti', 400), ciudad: opcional('Ciudad', 40),
  comunidad: z.union([z.enum(COMUNIDADES), z.literal('')]), disponibilidad: z.enum(DISPONIBILIDAD_IDS),
  stats: z.array(par).max(3, 'Como mucho 3 cifras destacadas.'), datos: z.array(par).max(8, 'Como mucho 8 datos.'),
  trayectoria: z.array(z.object({ periodo: texto('Periodo', 14), club: texto('Club', 50), detalle: opcional('Detalle', 60) })).max(20),
});
export const CambioTipo = z.object({ tipo: z.enum(TIPO_IDS), evento: opcional('Competición o título', 40), detalle: opcional('Detalle', 60), inicio: fecha.nullish(), fin: fecha.nullish() }).superRefine((t, x) => {
  const falta = (path: string, message: string) => x.addIssue({ code: 'custom', path: [path], message });
  if (['prep', 'comp', 'oro'].includes(t.tipo) && !t.evento) falta('evento', 'Escribe la competición o el título.');
  if (t.tipo === 'prep' && !t.inicio) falta('inicio', 'Indica cuándo empieza.');
  if (t.tipo === 'oro' && !t.inicio) falta('inicio', 'Indica el día de la victoria.');
  if (t.tipo === 'comp' && !t.fin) falta('fin', 'Indica cuándo termina.');
  if (t.inicio && t.fin && t.fin < t.inicio) falta('fin', 'La fecha final no puede ser anterior a la inicial.');
});
export const LogroNuevo = z.object({ titulo: texto('Logro', 20), anio: z.coerce.number('Escribe el año.').int().min(1950, 'Revisa el año.').max(new Date().getFullYear() + 1, 'Revisa el año.'), metal: z.enum(METAL_IDS), dibujo: z.enum(DIBUJO_IDS), detalle: opcional('Reverso', 45) });
export const Destacados = z.object({ ids: z.array(z.uuid()).max(3, 'Como mucho 3 tazos en el sobre.') });
export const Visibilidad = z.object({ visible: z.boolean() });
export const Mensaje = z.object({ motivo: z.enum(MOTIVO_IDS), nombre: texto('Tu nombre', 80), correo, texto: texto('Mensaje', 1000, 10) });
export const Compartir = z.object({ para: z.union([z.literal(''), usuario]).optional(), ids: z.array(z.uuid()).min(1, 'Elige al menos un cromo.').max(300) });
export const Ids = z.object({ ids: z.array(z.uuid()).min(1).max(500) });

const lista = <T extends z.ZodType>(e: T) => z.preprocess((v) => (v == null || v === '' ? [] : String(v).split(',')), z.array(e).max(60));
export const ConsultaFiltros = z.object({ deportes: lista(z.enum(DEPORTES)), disponibilidad: lista(z.enum(DISPONIBILIDAD_IDS)), tipos: lista(z.enum(TIPO_IDS)), comunidad: z.string().max(40).default(''), edadMax: z.coerce.number().int().min(16).max(99).default(99) });
export const ConsultaMazo = ConsultaFiltros.extend({ excluir: lista(z.uuid()) });
export const ConsultaBusqueda = ConsultaFiltros.extend({ q: z.string().trim().max(60).default(''), orden: z.enum(['apellido', 'deporte', 'joven']).default('apellido'), desde: z.coerce.number().int().min(0).max(100_000).default(0) });

/** Primer mensaje de error legible de un esquema, o null si los datos valen. */
export const primerError = (e: z.ZodType, datos: unknown) => { const r = e.safeParse(datos); return r.success ? null : (r.error.issues[0]?.message ?? 'Revisa los datos.'); };
export type RegistroDatos = z.input<typeof Registro>;
export type AltaDatos = z.input<typeof AltaDeportista>;
export type CambioCromoDatos = z.input<typeof CambioCromo>;
export type CambioTipoDatos = z.input<typeof CambioTipo>;
export type LogroDatos = z.input<typeof LogroNuevo>;
export type CambioDatosDatos = z.input<typeof CambioDatos>;

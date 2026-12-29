/** Valores cerrados que comparten la API, la web y la app móvil. */
export const TIPOS = [
  { id: 'temp', nombre: 'En temporada', nota: 'El cromo de siempre, sin nada que anunciar.' },
  { id: 'equipo', nombre: 'Busca equipo', nota: 'Con tiras para arrancar y botón de fichaje.' },
  { id: 'marca', nombre: 'Busca marca', nota: 'Con un hueco para el logo de quien te patrocine.' },
  { id: 'prep', nombre: 'Preparándose', nota: 'Un boceto que se colorea según se acerca la fecha.' },
  { id: 'comp', nombre: 'Compitiendo', nota: 'Metalizado, con la competición en marcha.' },
  { id: 'oro', nombre: 'Acaba de ganar', nota: 'Dorado durante 30 días.' },
] as const;
export type TipoId = (typeof TIPOS)[number]['id'];
export const TIPO_IDS = TIPOS.map((t) => t.id) as [TipoId, ...TipoId[]];
export const nombreTipo = (id: TipoId) => TIPOS.find((t) => t.id === id)!.nombre;

export const DISPONIBILIDAD = [
  { id: 'ofertas', nombre: 'Escucha ofertas' },
  { id: 'patrocinio', nombre: 'Busca patrocinio' },
  { id: 'contrato', nombre: 'Con contrato' },
] as const;
export type DisponibilidadId = (typeof DISPONIBILIDAD)[number]['id'];
export const DISPONIBILIDAD_IDS = DISPONIBILIDAD.map((d) => d.id) as [DisponibilidadId, ...DisponibilidadId[]];
export const nombreDisponibilidad = (id: DisponibilidadId) => DISPONIBILIDAD.find((d) => d.id === id)!.nombre;

export const DEPORTES = ['Atletismo', 'Automovilismo', 'Bádminton', 'Baloncesto', 'Baloncesto en silla', 'Balonmano', 'Béisbol', 'Boccia', 'Boxeo', 'Ciclismo', 'Escalada', 'Esgrima', 'Esquí', 'Fútbol', 'Fútbol sala', 'Gimnasia', 'Goalball', 'Golf', 'Halterofilia', 'Hípica', 'Hockey', 'Judo', 'Kárate', 'Lucha', 'Motociclismo', 'Natación', 'Pádel', 'Parapowerlifting', 'Patinaje', 'Pelota', 'Pentatlón', 'Piragüismo', 'Remo', 'Rugby', 'Skateboarding', 'Snowboard', 'Surf', 'Taekwondo', 'Tenis', 'Tenis de mesa', 'Tiro', 'Tiro con arco', 'Triatlón', 'Vela', 'Voleibol', 'Waterpolo', 'Otro'] as const;

export const COMUNIDADES = ['Andalucía', 'Aragón', 'Asturias', 'C. de Madrid', 'C. Valenciana', 'Canarias', 'Cantabria', 'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Ceuta', 'Extremadura', 'Galicia', 'Illes Balears', 'La Rioja', 'Melilla', 'Navarra', 'País Vasco', 'R. de Murcia', 'Fuera de España'] as const;

export const COLORES = [
  { nombre: 'Rojo', c1: '#D2142F', c2: '#FFFFFF' },
  { nombre: 'Azul', c1: '#1746D1', c2: '#FFFFFF' },
  { nombre: 'Verde', c1: '#0B8A52', c2: '#FFFFFF' },
  { nombre: 'Amarillo', c1: '#FFD400', c2: '#1C1C28' },
  { nombre: 'Naranja', c1: '#F28A00', c2: '#1C1C28' },
  { nombre: 'Morado', c1: '#6A2FA0', c2: '#FFFFFF' },
] as const;

export const METALES = [
  { id: 'oro', nombre: 'Oro', color: '#F5B81C' },
  { id: 'plata', nombre: 'Plata', color: '#B9C0CE' },
  { id: 'bronce', nombre: 'Bronce', color: '#C77B43' },
  { id: 'acero', nombre: 'Acero', color: '#6F7B92' },
] as const;
export type MetalId = (typeof METALES)[number]['id'];
export const METAL_IDS = METALES.map((m) => m.id) as [MetalId, ...MetalId[]];

export const DIBUJOS = [
  { id: 'copa', nombre: 'Copa', d1: 'M28 14H72V34C72 52 63 62 55 64V74H70V86H30V74H45V64C37 62 28 52 28 34Z', d2: 'M28 22H14C14 40 22 48 33 48M72 22H86C86 40 78 48 67 48' },
  { id: 'medalla', nombre: 'Medalla', d1: 'M50 38A25 25 0 1 1 50 88A25 25 0 1 1 50 38Z', d2: 'M34 8L46 38M66 8L54 38M50 52V74M45 56L50 52' },
  { id: 'estrella', nombre: 'Estrella', d1: 'M50 8L62 36L92 39L69 59L76 89L50 73L24 89L31 59L8 39L38 36Z', d2: '' },
  { id: 'crono', nombre: 'Récord', d1: 'M50 26A32 32 0 1 1 50 90A32 32 0 1 1 50 26ZM42 8H58V20H42Z', d2: 'M50 58V40M50 58L62 66M50 20V26' },
  { id: 'escudo', nombre: 'Escudo', d1: 'M50 8L84 18V48C84 70 68 84 50 92C32 84 16 70 16 48V18Z', d2: 'M18 42H82M50 42V88' },
  { id: 'subida', nombre: 'Subida', d1: 'M10 88V66H34V46H58V26H50L70 6L90 26H82V88Z', d2: 'M34 66V88M58 46V88' },
] as const;
export type DibujoId = (typeof DIBUJOS)[number]['id'];
export const DIBUJO_IDS = DIBUJOS.map((d) => d.id) as [DibujoId, ...DibujoId[]];

export const MOTIVOS = [
  { id: 'fichaje', nombre: 'Fichaje', texto: (n: string) => `Hola, ${n}. Represento a un club y nos interesa tu perfil. ¿Podemos hablar esta semana?` },
  { id: 'patrocinio', nombre: 'Patrocinio', texto: (n: string) => `Hola, ${n}. Queremos proponerte un acuerdo de patrocinio. ¿Te cuento los detalles?` },
  { id: 'prensa', nombre: 'Prensa', texto: (n: string) => `Hola, ${n}. Preparo un reportaje y me gustaría entrevistarte. ¿Cuándo te viene bien?` },
  { id: 'saludo', nombre: 'Saludo', texto: (n: string) => `Hola, ${n}. Sigo tu trayectoria y quería darte la enhorabuena.` },
] as const;
export type MotivoId = (typeof MOTIVOS)[number]['id'];
export const MOTIVO_IDS = MOTIVOS.map((m) => m.id) as [MotivoId, ...MotivoId[]];

export const DIAS_DESCARTE = 100;
export const DIAS_VICTORIA = 30;
export const DIAS_BOCETO = 60;
export const MAX_DESTACADOS = 3;
export const MAX_VIDEO_MB = 100;
/** Límite cuando los vídeos se guardan en la base de datos, que tiene mucho menos espacio. */
export const MAX_VIDEO_BD_MB = 20;
export const MAX_FOTO_MB = 8;

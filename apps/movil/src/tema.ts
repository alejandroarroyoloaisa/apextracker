import type { Fuentes } from '@apextracker/comun';

export const C = { rojo: '#DE2D28', rojo2: '#B81A14', amarillo: '#FFD21F', tinta: '#14141E', suave: '#E9ECF5', linea: '#D5D9E6', blanco: '#FFFFFF', azul: '#2456C7', cielo: '#CDEBFA', tintaAlbum: '#14318F' };
export const F = { titulo: 'LilitaOne_400Regular', normal: 'Rubik_400Regular', media: 'Rubik_600SemiBold', fuerte: 'Rubik_700Bold', extra: 'Rubik_800ExtraBold' };
/** En móvil, cada grosor de la letra es una fuente distinta. */
export const FUENTES: Fuentes = { titulo: `font-family="${F.titulo}"`, fuerte: `font-family="${F.extra}"`, media: `font-family="${F.media}"` };

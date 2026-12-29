import { DIAS_BOCETO, DIAS_VICTORIA, type TipoId } from './catalogos.ts';

/** Lo que el deportista declara; las fechas van como AAAA-MM-DD. */
export interface TipoDeclarado {
  tipo: TipoId;
  inicio?: string | null;
  fin?: string | null;
}

const DIA = 86_400_000;
const aUtc = (f: string) => Date.parse(f.slice(0, 10) + 'T00:00:00Z');
export const diasEntre = (desde: string, hasta: string) => Math.round((aUtc(hasta) - aUtc(desde)) / DIA);

/** Fecha de hoy en la zona horaria de la aplicación, como AAAA-MM-DD. */
export const hoy = (ahora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);

/**
 * Tipo de cromo que se enseña un día concreto. Las fechas mandan:
 * Preparándose pasa a Compitiendo el día de la prueba y vuelve a En temporada al terminar;
 * Acaba de ganar dura 30 días desde la victoria.
 * La función SQL `tipo_vigente` aplica la misma regla; las pruebas comprueban que coinciden.
 */
export function tipoVigente(t: TipoDeclarado, dia: string): TipoId {
  const fin = t.fin ?? t.inicio;
  if (t.tipo === 'prep') {
    if (!t.inicio || dia < t.inicio) return 'prep';
    return dia <= fin! ? 'comp' : 'temp';
  }
  if (t.tipo === 'comp') return fin && dia > fin ? 'temp' : 'comp';
  if (t.tipo === 'oro') return t.inicio && diasEntre(t.inicio, dia) >= DIAS_VICTORIA ? 'temp' : 'oro';
  return t.tipo;
}

export const diasHasta = (inicio: string | null | undefined, dia: string) => (inicio ? Math.max(0, diasEntre(dia, inicio)) : null);

/** Porcentaje del boceto ya coloreado: empieza a los 60 días y termina el día de la prueba. */
export const porcentajeBoceto = (dias: number | null) =>
  Math.max(6, Math.min(100, Math.round(100 - ((dias ?? DIAS_BOCETO) / DIAS_BOCETO) * 100)));

export const faltan = (dias: number | null) => (dias == null ? 'Preparándose' : dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`);

const lineal = (v: number) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export function luminancia(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => lineal(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export const textoSobre = (fondo: string) => (luminancia(fondo) > 0.19 ? '#14141E' : '#FFFFFF');
/** Color de la franja del nombre: el de la equipación, o el secundario si el principal es casi blanco. */
export const colorFranja = (c1: string, c2: string) => (luminancia(c1) <= 0.6 ? c1 : luminancia(c2) <= 0.6 ? c2 : '#1C1C28');

export const iniciales = (nombre: string, apellidos: string) => ((nombre[0] ?? '') + (apellidos[0] ?? '')).toUpperCase();
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const duracion = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

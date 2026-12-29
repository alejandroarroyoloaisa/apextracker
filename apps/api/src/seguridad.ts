import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriva = promisify(scrypt) as (clave: string, sal: Buffer, largo: number, op: object) => Promise<Buffer>;
const COSTE = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function cifraClave(clave: string) {
  const sal = randomBytes(16);
  return `${sal.toString('base64')}.${(await deriva(clave, sal, 32, COSTE)).toString('base64')}`;
}
/** Tarda lo mismo exista o no la cuenta, para no revelar qué correos están registrados. */
export async function compruebaClave(clave: string, guardada?: string) {
  const [sal, hash] = (guardada ?? `${'A'.repeat(22)}==.${'A'.repeat(43)}=`).split('.') as [string, string];
  const ok = timingSafeEqual(await deriva(clave, Buffer.from(sal, 'base64'), 32, COSTE), Buffer.from(hash, 'base64'));
  return ok && guardada !== undefined;
}
export const nuevoToken = () => randomBytes(32).toString('base64url');
export const nuevoCodigo = () => String(randomInt(1_000_000)).padStart(6, '0');
export const resumen = (t: string) => createHash('sha256').update(t).digest();
export const mismoResumen = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

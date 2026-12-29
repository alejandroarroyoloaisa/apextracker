import { randomUUID } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { copyFile, mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Bd, Consulta } from './bd.ts';

/** Reconoce el formato por su contenido: la extensión y el tipo que declara el cliente no son de fiar. */
export function formato(b: Buffer): { ext: string; clase: 'foto' | 'video' } | null {
  const t = (i: number, f: number) => b.toString('latin1', i, f);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', clase: 'foto' };
  if (t(0, 8) === '\x89PNG\r\n\x1a\n') return { ext: 'png', clase: 'foto' };
  if (t(0, 4) === 'RIFF' && t(8, 12) === 'WEBP') return { ext: 'webp', clase: 'foto' };
  if (t(4, 8) === 'ftyp') return ['heic', 'heix', 'mif1', 'avif'].includes(t(8, 12)) ? null : { ext: t(8, 10) === 'qt' ? 'mov' : 'mp4', clase: 'video' };
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { ext: 'webm', clase: 'video' };
  return null;
}

const NOMBRE = /^[0-9a-f-]{36}\.(jpg|png|webp|mp4|mov|webm)$/, ESPACIO_BD = 400 * 1024 * 1024;

/**
 * Fotos y vídeos. Se sirven siempre desde el disco. Con `enBd`, la copia buena está en PostgreSQL y el disco es solo
 * una caché: si el alojamiento lo vacía al reiniciar, cada archivo se recupera la primera vez que alguien lo pide.
 */
export function abreDeposito(carpeta: string, bd: Pick<Bd, 'q'>, enBd: boolean) {
  const enBdGuarda = (q: Consulta, nombre: string, contenido: Buffer) => q('insert into archivos (nombre, contenido) values ($1, $2)', [nombre, contenido]);
  return {
    async guarda(origen: Readable & { truncated?: boolean }, clase: 'foto' | 'video') {
      await mkdir(carpeta, { recursive: true });
      const id = randomUUID(), temporal = join(carpeta, `.${id}.subiendo`);
      try {
        await pipeline(origen, createWriteStream(temporal));
        if (origen.truncated) return { error: 'grande' as const };
        const f = await open(temporal), cabecera = Buffer.alloc(16);
        try { await f.read(cabecera, 0, 16, 0); } finally { await f.close(); }
        const tipo = formato(cabecera);
        if (tipo?.clase !== clase) return { error: 'formato' as const };
        const nombre = `${id}.${tipo.ext}`;
        if (enBd) {
          const [uso] = await bd.q('select coalesce(sum(tamano), 0)::float8 as total from archivos');
          if (uso!.total + (await stat(temporal)).size > ESPACIO_BD) return { error: 'lleno' as const };
          await enBdGuarda(bd.q, nombre, await readFile(temporal));
        }
        await rename(temporal, join(carpeta, nombre));
        return { ruta: `/archivos/${nombre}` };
      } finally { await rm(temporal, { force: true }); }
    },
    /** Incorpora un archivo que ya está en el ordenador, como los vídeos de demostración. */
    async copia(origen: URL, ext: string, q: Consulta = bd.q) {
      await mkdir(carpeta, { recursive: true });
      const nombre = `${randomUUID()}.${ext}`;
      if (enBd) await enBdGuarda(q, nombre, await readFile(origen));
      await copyFile(origen, join(carpeta, nombre));
      return `/archivos/${nombre}`;
    },
    /** Deja en el disco un archivo que solo está en la base de datos. */
    async recupera(nombre: string) {
      if (!enBd || !NOMBRE.test(nombre) || existsSync(join(carpeta, nombre))) return;
      const [f] = await bd.q('select contenido from archivos where nombre = $1', [nombre]);
      if (!f) return;
      const temporal = join(carpeta, `.${randomUUID()}.bajando`);
      try { await writeFile(temporal, f.contenido); await rename(temporal, join(carpeta, nombre)); } finally { await rm(temporal, { force: true }); }
    },
    async borra(ruta: string | null | undefined) {
      if (!ruta) return;
      const nombre = basename(ruta);
      if (enBd) await bd.q('delete from archivos where nombre = $1', [nombre]);
      await rm(join(carpeta, nombre), { force: true });
    },
  };
}
export type Deposito = ReturnType<typeof abreDeposito>;

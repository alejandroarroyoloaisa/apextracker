import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v); // las fechas viajan como AAAA-MM-DD, sin zona horaria

export type Fila = Record<string, any>;
export type Consulta = (texto: string, valores?: unknown[]) => Promise<Fila[]>;

export function abreBd(url: string) {
  const grupo = new pg.Pool({ connectionString: url, max: 10 });
  grupo.on('error', (e) => console.error('Conexión con la base de datos perdida:', e.message));
  const q: Consulta = async (t, v) => (await grupo.query(t, v)).rows;
  return {
    q,
    async transaccion<T>(f: (q: Consulta) => Promise<T>): Promise<T> {
      const c = await grupo.connect();
      try {
        await c.query('begin');
        const r = await f(async (t, v) => (await c.query(t, v)).rows);
        await c.query('commit');
        return r;
      } catch (e) { await c.query('rollback').catch(() => null); throw e; }
      finally { c.release(); }
    },
    /** Aplica en orden los ficheros de sql/ que falten. Es seguro ejecutarlo varias veces. */
    async migra() {
      const dir = new URL('../sql/', import.meta.url), hechas: string[] = [];
      await this.transaccion(async (tq) => {
        await tq('select pg_advisory_xact_lock(4015)');
        await tq('create table if not exists migraciones (nombre text primary key, aplicada timestamptz not null default now())');
        const ya = new Set((await tq('select nombre from migraciones')).map((f) => f.nombre));
        for (const n of (await readdir(dir)).filter((n) => n.endsWith('.sql')).sort()) {
          if (ya.has(n)) continue;
          await tq(await readFile(new URL(n, dir), 'utf8'));
          await tq('insert into migraciones values ($1)', [n]);
          hechas.push(n);
        }
      });
      return hechas;
    },
    cierra: () => grupo.end(),
  };
}
export type Bd = ReturnType<typeof abreBd>;

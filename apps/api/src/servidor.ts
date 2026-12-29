import { mantieneDemo } from '../demo/datos.ts';
import { ajustes } from './ajustes.ts';
import { crearApp } from './app.ts';
import { abreDeposito } from './archivos.ts';
import { abreBd } from './bd.ts';
import { abreCartero, reparte } from './correo.ts';

const bd = abreBd(ajustes.bdUrl), cartero = abreCartero(ajustes), deposito = abreDeposito(ajustes.carpeta, bd, ajustes.archivosEnBd);
await bd.migra();
const app = await crearApp(bd, cartero, ajustes);

/** Tareas periódicas: versiones de los cromos que cambian por fecha, correos pendientes y limpieza. */
async function repasa() {
  if (ajustes.demo) await mantieneDemo(bd, deposito).catch((e) => console.error('Datos de demostración:', e.message));
  await bd.q('select guarda_versiones()');
  await reparte(bd, cartero);
  await bd.q('delete from sesiones where caduca < now()');
  await bd.q('delete from codigos where caduca < now()');
  await bd.q('delete from descartes where hasta < now()');
}
const conAviso = () => repasa().catch((e) => console.error('Repaso periódico:', e.message));
await conAviso();
const reloj = setInterval(conAviso, 10 * 60_000);

await app.listen({ port: ajustes.puerto, host: '0.0.0.0' });
console.log(`API de ApexTracker en http://localhost:${ajustes.puerto}/api`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, async () => { clearInterval(reloj); await app.close(); await bd.cierra(); process.exit(0); });

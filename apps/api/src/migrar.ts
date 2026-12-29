import { ajustes } from './ajustes.ts';
import { abreBd } from './bd.ts';

const bd = abreBd(ajustes.bdUrl);
const hechas = await bd.migra();
console.log(hechas.length ? `Migraciones aplicadas: ${hechas.join(', ')}` : 'La base de datos ya estaba al día.');
await bd.cierra();

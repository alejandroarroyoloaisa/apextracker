/** Carga los datos de demostración. Se puede ejecutar varias veces. */
import { ajustes } from '../src/ajustes.ts';
import { abreDeposito } from '../src/archivos.ts';
import { abreBd } from '../src/bd.ts';
import { CLAVE_DEMO, DOMINIO, cargaDemo } from './datos.ts';

const bd = abreBd(ajustes.bdUrl);
await bd.migra();
await cargaDemo(bd, abreDeposito(ajustes.carpeta, bd, ajustes.archivosEnBd));
await bd.cierra();
console.log(`Datos de demostración listos. Contraseña de todas las cuentas: ${CLAVE_DEMO}\n  lucas@${DOMINIO}   colecciona, sin faceta de deportista\n  marina@${DOMINIO}  deportista que también colecciona`);

import { resolve } from 'node:path';

const e = process.env;
export const ajustes = {
  puerto: Number(e.PUERTO ?? e.PORT ?? 4000),
  bdUrl: e.BD_URL ?? e.DATABASE_URL ?? 'postgres://apex:apex@localhost:5435/apextracker',
  smtpUrl: e.SMTP_URL ?? '',
  correoDe: e.CORREO_DE ?? 'ApexTracker <no-responder@apextracker.test>',
  urlWeb: (e.URL_WEB ?? e.RENDER_EXTERNAL_URL ?? 'http://localhost:5173').replace(/\/$/, ''),
  origenes: (e.ORIGENES ?? '').split(',').map((o) => o.trim()).filter(Boolean),
  cookieSegura: e.COOKIE_SEGURA === 'si',
  carpeta: resolve(e.CARPETA_ARCHIVOS ?? './archivos'),
  proxy: e.TRAS_PROXY === 'si',
  archivosEnBd: e.ARCHIVOS_EN_BD === 'si',
  demo: e.DEMO === 'si',
  limites: true,
};
export type Ajustes = typeof ajustes;

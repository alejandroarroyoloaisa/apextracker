import nodemailer from 'nodemailer';
import { MOTIVOS } from '@apextracker/comun';
import type { Ajustes } from './ajustes.ts';
import type { Bd } from './bd.ts';

export interface Carta { para: string; asunto: string; texto: string; responderA?: { name: string; address: string } }
export type Cartero = (c: Carta) => Promise<void>;

export function abreCartero(a: Ajustes): Cartero {
  if (!a.smtpUrl) return async (c) => console.log(`\n[Correo sin enviar: falta SMTP_URL]\nPara: ${c.para}\nAsunto: ${c.asunto}\n\n${c.texto}\n`);
  const t = nodemailer.createTransport(a.smtpUrl);
  return async (c) => { await t.sendMail({ from: a.correoDe, to: c.para, subject: c.asunto, text: c.texto, replyTo: c.responderA }); };
}

/** Envía los mensajes pendientes. Si el servidor de correo falla, se quedan en la cola para el siguiente intento. */
export async function reparte(bd: Bd, cartero: Cartero, solo?: string) {
  const pendientes = await bd.q(
    `update mensajes set intentos = intentos + 1 where id in (select id from mensajes where enviado is null and intentos < 8 and ($1::uuid is null or id = $1) order by creado limit 50 for update skip locked)
     returning *, (select correo from usuarios where id = deportista_id) as destino, (select nombre from usuarios where id = deportista_id) as deportista`, [solo ?? null]);
  for (const m of pendientes) {
    const motivo = MOTIVOS.find((x) => x.id === m.motivo)?.nombre ?? 'Mensaje';
    try {
      await cartero({
        para: m.destino, asunto: `${motivo}: ${m.nombre} te ha escrito en ApexTracker`, responderA: { name: m.nombre, address: m.correo },
        texto: `Hola, ${m.deportista}:\n\n${m.nombre} ha visto tu cromo y te escribe.\n\n${m.texto}\n\nPara contestar, responde a este correo: llegará a ${m.correo}.\nTu dirección no se ha compartido con nadie.\n\nApexTracker`,
      });
      await bd.q('update mensajes set enviado = now() where id = $1', [m.id]);
    } catch (e) { console.error(`Mensaje ${m.id} sin enviar (intento ${m.intentos}):`, (e as Error).message); }
  }
}

/** Utilidades de las pruebas con navegador. Usan el Chrome instalado y los datos de demostración. */
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
export async function ejecuta(recorridos) {
  const nav = await chromium.launch({ executablePath: CHROME }); let mal = 0;
  await Promise.all(Object.entries(recorridos).map(async ([nombre, f]) => {
    const cto = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.CAPTURAS ? 2 : 1, locale: 'es-ES' }), g = await cto.newPage(), pasos = []; let actual = 'inicio';
    g.setDefaultTimeout(7000); g.on('pageerror', (e) => { mal++; console.log(`✖ ${nombre}: error de página: ${e.message}`); }); g.on('dialog', (d) => d.accept());
    const paso = async (t, p) => { actual = t; if ((await p()) === false) throw new Error('no se cumple'); pasos.push(t); };
    const espera = async (c, ms = 5000) => { const t = Date.now(); for (;;) { if (await c().catch(() => false)) return true; if (Date.now() - t > ms) return false; await g.waitForTimeout(60); } };
    try { await f({ g, cto, paso, espera, hay: (t) => espera(async () => (await g.locator('body').innerText()).match(t) !== null) }); console.log(`✔ ${nombre}: ${pasos.length} pasos`); }
    catch (e) { mal++; console.log(`✖ ${nombre}, en «${actual}»: ${e.message.split('\n').slice(0, 3).join(' ')}`); if (process.env.CAPTURAS) await g.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png` }); }
    await cto.close();
  }));
  await nav.close(); process.exit(mal ? 1 : 0);
}
export const DOMINIO = 'demo.apextracker.test', CLAVE = 'apextracker';

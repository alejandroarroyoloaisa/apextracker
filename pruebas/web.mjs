import { CLAVE, DOMINIO, ejecuta } from './navegador.mjs';

const U = process.env.URL_WEB ?? 'http://localhost:4000', n = Date.now().toString(36);
const entra = async (g, quien) => { await g.goto(U + '/entrar'); await g.getByLabel('Correo').fill(`${quien}@${DOMINIO}`); await g.getByLabel('Contraseña').fill(CLAVE); await g.getByRole('button', { name: 'Entrar', exact: true }).click(); await g.getByRole('heading', { name: 'Descubrir' }).waitFor(); };
const registra = async (g, u) => { await g.goto(U + '/registro'); for (const [k, v] of [['Nombre', 'Ana'], ['Apellidos', 'Prueba'], ['Usuario', u], ['Correo', `${u}@${DOMINIO}`], ['Contraseña', 'clave-larga-1']]) await g.getByLabel(k, { exact: true }).fill(v); await g.getByRole('button', { name: 'Crear cuenta' }).click(); await g.getByRole('heading', { name: 'Descubrir' }).waitFor(); };
const album = async (g) => Number((await g.locator('nav').innerText()).match(/Álbum · (\d+)/)[1]);
const boton = (g, t) => g.getByRole('button', { name: t }).first();

await ejecuta({
  async descubrir({ g, paso, espera, hay }) {
    await paso('registro', () => registra(g, `d${n}`));
    const arrastra = async (d) => { await g.waitForTimeout(350); const c = await g.locator('.carta').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2; await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x + d / 2, y, { steps: 4 }); await g.mouse.move(x + d, y, { steps: 4 }); await g.mouse.up(); };
    await g.locator('.carta').waitFor();
    await paso('arrastrar a la derecha guarda', async () => { await arrastra(170); return espera(async () => (await album(g)) === 1); });
    await paso('un arrastre corto no decide', async () => { await arrastra(40); await g.waitForTimeout(500); return (await album(g)) === 1; });
    await paso('tocar da la vuelta al cromo', async () => { await g.locator('.carta').click(); return espera(async () => (await g.locator('.carta .gira.vuelta').count()) === 1); });
    await paso('arrastrar a la izquierda descarta', async () => { await arrastra(-170); await g.waitForTimeout(500); return (await album(g)) === 1; });
    await paso('guardar con el botón y deshacer', async () => { await boton(g, 'Al álbum').click(); if (!(await espera(async () => (await album(g)) === 2))) return false; await boton(g, 'Deshacer').click(); return espera(async () => (await album(g)) === 1); });
    await paso('la flecha del teclado también guarda', async () => { await g.waitForTimeout(400); await g.keyboard.press('ArrowRight'); return espera(async () => (await album(g)) === 2); });
    await paso('filtrar por tipo', async () => { await boton(g, 'Filtros').click(); await boton(g, 'Busca equipo').click(); await boton(g, 'Aplicar').click(); return hay(/Filtros · 1/); });
    await paso('agotar el sobre', async () => { for (let i = 0; i < 6 && !(await g.getByText('No quedan cromos').count()); i++) { await boton(g, 'Ahora no').click(); await g.waitForTimeout(600); } return hay(/No quedan cromos en el sobre/); });
    await paso('recuperar un descarte', async () => { await g.goto(U + '/descartados'); await g.getByRole('checkbox').first().waitFor(); const antes = await g.getByRole('checkbox').count(); if (!(await hay(/Vuelve en 100 días/))) return false; await g.getByRole('checkbox').first().check(); await boton(g, 'Recuperar 1').click(); return espera(async () => (await g.getByRole('checkbox').count()) === antes - 1); });
  },
  async visitante({ g, paso, espera, hay }) {
    await paso('la portada se ve sin cuenta', async () => { await g.goto(U); return hay(/caben en un álbum/); });
    await paso('buscar sin tildes', async () => { await g.goto(U + '/buscar'); await g.getByRole('searchbox').fill('santamaria'); return espera(async () => (await g.locator('.resultados li').count()) === 1); });
    await paso('perfil', async () => { await g.locator('.resultados a').click(); return hay(/Disponible para fichar/); });
    await paso('girar un tazo', async () => { await g.locator('.tazo-boton').first().click(); return (await g.locator('.tazo-boton').first().getAttribute('aria-pressed')) === 'true'; });
    await paso('ver un vídeo', async () => { await g.getByRole('button', { name: /Ver el vídeo/ }).first().click(); const ok = await espera(() => g.locator('dialog video').evaluate((v) => v.currentTime > 0.1)); await boton(g, 'Cerrar el vídeo').click(); return ok; });
    await paso('proponer un fichaje sin cuenta', async () => { await g.getByRole('link', { name: 'Proponer un fichaje' }).click(); await boton(g, 'Enviar mensaje').click(); if (!(await g.getByRole('alert').count())) return false; await g.getByLabel('Tu nombre').fill('Club de prueba'); await g.getByLabel('Tu correo').fill(`club${n}@ejemplo.test`); await boton(g, 'Enviar mensaje').click(); return hay(/Mensaje enviado/); });
    await paso('guardar pide entrar', async () => { await g.goto(U + '/album'); return hay(/He olvidado la contraseña/); });
  },
  async coleccion({ g, paso, espera, hay }) {
    await paso('entrar', () => entra(g, 'lucas'));
    await paso('álbum con un cromo en pausa', async () => { await g.goto(U + '/album'); return hay(/En pausa/); });
    await paso('filtrar el álbum', async () => { await boton(g, 'Compitiendo').click(); return espera(async () => (await g.locator('.rejilla .enlace-cromo').count()) === 1); });
    await paso('versiones conseguidas', async () => { await g.locator('.rejilla .enlace-cromo').click(); return hay(/3 de 6/); });
    await paso('compartir con un usuario', async () => { await g.goto(U + '/compartir'); await boton(g, /Compartir a/).waitFor(); await g.getByLabel('Usuario de ApexTracker').fill('@marina.quesada'); await boton(g, 'Enviar').click(); return hay(/Enviado a @marina.quesada: 4 cromos/); });
    await paso('abrir lo recibido', async () => { await g.goto(U + '/recibidos'); await g.getByRole('link', { name: /Dídac/ }).first().click(); return hay(/El álbum de Dídac/); });
    await paso('guardar los que faltan', async () => { await boton(g, /que me faltan/).click(); return espera(async () => (await album(g)) === 8); });
  },
  async deportista({ g, cto, paso, espera, hay }) {
    await paso('registro', () => registra(g, `p${n}`));
    await paso('crear el cromo', async () => { await g.goto(U + '/mi-cromo/crear'); await g.getByLabel('Deporte').selectOption('Vela'); await g.getByLabel('Posición o prueba').fill('ILCA 6'); await g.getByLabel('Club o equipo').fill('Club Náutico'); await g.getByLabel('Dorsal').fill('88'); if (!(await hay(/Completa los 5 datos/))) return false; await g.getByLabel('Fecha de nacimiento').fill('2001-04-03'); await boton(g, 'Publicar mi cromo').click(); return hay(/Guardar mi cromo/); });
    await paso('editar trayectoria y cifras', async () => { await boton(g, 'Añadir').click(); await g.getByLabel('Dato 1').fill('regatas'); await g.getByLabel('Valor 1').fill('41'); await boton(g, 'Añadir etapa').click(); await g.getByLabel('Periodo').fill('2024-hoy'); await g.getByLabel('Club', { exact: true }).fill('Club Náutico'); await boton(g, 'Guardar mi cromo').click(); return hay(/Tu cromo está publicado/); });
    await paso('subir un vídeo', async () => { await g.locator('input[type=file][accept^=video]').setInputFiles(new URL('../apps/api/demo/videos/1-1.mp4', import.meta.url).pathname.replace(/%20/g, ' ')); return espera(async () => (await g.locator('.lista-videos li').innerText()).includes('0:06'), 8000); });
    await paso('elegir Preparándose', async () => { await g.goto(U + '/mi-cromo/tipo'); await boton(g, 'Preparándose').click(); await boton(g, 'Usar «').click(); if (!(await g.getByRole('alert').count())) return false; const d = new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10); await g.getByLabel('Competición', { exact: true }).fill('Trofeo Sofía'); await g.getByLabel('Empieza el').fill(d); await boton(g, 'Usar «').click(); return hay(/Guardar mi cromo/); });
    await paso('crear un tazo', async () => { await g.goto(U + '/mi-cromo/logros/nuevo'); await g.getByLabel('Logro').fill('Campeona de España'); await boton(g, 'Plata').click(); await boton(g, 'Añadir a mis logros').click(); return hay(/1 de 3 en el sobre/); });
    let perfil;
    await paso('perfil propio completo', async () => { await g.goto(U + '/cuenta'); await g.getByRole('link', { name: 'Ver mi perfil como lo ven los demás' }).click(); perfil = await espera(async () => /\/d\//.test(g.url())) && g.url(); return (await hay(/Trofeo Sofía[\s\S]*Campeona de España/)) && (await hay(/Editar mi cromo/)); });
    await paso('ocultarse lo retira de la web', async () => { await g.goto(U + '/cuenta'); await g.getByRole('switch').click(); if (!(await hay(/No sales en Descubrir/))) return false; const otra = await cto.browser().newPage(); await otra.goto(perfil); await otra.getByText('Este perfil no existe o está oculto.').waitFor(); await otra.close(); });
    await paso('eliminar la cuenta', async () => { await g.goto(U + '/datos'); await boton(g, 'Eliminar mi cuenta').click(); await g.getByLabel('Escribe tu contraseña').fill('clave-larga-1'); await boton(g, 'Eliminar para siempre').click(); return hay(/caben en un álbum/); });
  },
});

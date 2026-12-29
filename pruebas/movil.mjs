/** Recorre la app de React Native en su vista previa web. Antes: npm run previa -w apps/movil */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLAVE, DOMINIO, ejecuta } from './navegador.mjs';

const raiz = process.env.PREVIA ?? fileURLToPath(new URL('../apps/movil/dist', import.meta.url)), n = Date.now().toString(36), U = 'http://localhost:8081', TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };
const srv = createServer(async (r, s) => { const ruta = decodeURIComponent(r.url.split('?')[0]), f = extname(ruta) ? ruta : '/index.html'; try { const d = await readFile(join(raiz, f)); s.writeHead(200, { 'content-type': TIPO[extname(f)] ?? 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(8081);
srv.unref();
const boton = (g, t) => g.getByRole('button', { name: t }).filter({ visible: true }).last(), campo = (g, t) => g.getByLabel(t, { exact: true }).filter({ visible: true }).last(), ve = (g, t) => g.getByText(t).filter({ visible: true }).last().waitFor(), pestana = (g, t) => g.getByRole('tab', { name: t }).click();
const entra = async (g, q) => { await g.goto(U); await boton(g, 'Ya tengo cuenta').click(); await campo(g, 'Correo').fill(`${q}@${DOMINIO}`); await campo(g, 'Contraseña').fill(CLAVE); await boton(g, 'Entrar').click(); await g.getByTestId('carta').waitFor(); };
const registra = async (g, u) => { await g.goto(U); await boton(g, 'Empezar mi álbum').click(); for (const [k, v] of [['Nombre', 'Ana'], ['Apellidos', 'Prueba'], ['Usuario', u], ['Correo', `${u}@${DOMINIO}`], ['Contraseña', 'clave-larga-1']]) await campo(g, k).fill(v); await boton(g, 'Crear cuenta').click(); await g.getByTestId('carta').waitFor(); };
const album = async (g) => Number((await g.getByRole('tab', { name: /Álbum/ }).innerText()).match(/(\d+)/)[1]);
const foto = (g, f) => (process.env.CAPTURAS ? g.screenshot({ path: `${process.env.CAPTURAS}/m-${f}.png` }) : null);

await ejecuta({
  async m_descubrir({ g, paso, espera }) {
    await paso('bienvenida', async () => { await g.goto(U); await ve(g, /caben en un álbum/); await g.waitForTimeout(500); await foto(g, '01bienvenida'); });
    await paso('registro', () => registra(g, `m${n}`)); await g.waitForTimeout(400); await foto(g, '02descubrir');
    const arrastra = async (d) => { await g.waitForTimeout(350); const c = await g.getByTestId('carta').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2; await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x + d / 2, y, { steps: 4 }); await g.mouse.move(x + d, y, { steps: 4 }); if (Math.abs(d) === 171) await foto(g, '03arrastre'); await g.mouse.up(); };
    await paso('arrastrar a la derecha guarda', async () => { await arrastra(171); return espera(async () => (await album(g)) === 1); });
    await paso('un arrastre corto no decide', async () => { await arrastra(40); await g.waitForTimeout(500); return (await album(g)) === 1; });
    await paso('arrastrar a la izquierda descarta', async () => { await arrastra(-170); await g.waitForTimeout(500); return (await album(g)) === 1; });
    await paso('tocar da la vuelta', async () => { await arrastra(0); await g.waitForTimeout(600); await foto(g, '04reverso'); });
    await paso('guardar con el botón y deshacer', async () => { await boton(g, 'Al álbum').click(); if (!(await espera(async () => (await album(g)) === 2))) return false; await boton(g, 'Deshacer').click(); return espera(async () => (await album(g)) === 1); });
    await paso('si la red falla, avisa y no pierde el cromo', async () => { const antes = await album(g); await g.route('**/api/album/*', (r) => r.abort()); await g.waitForTimeout(350); await boton(g, 'Al álbum').click(); await ve(g, /No se ha guardado tu última decisión/); await g.unroute('**/api/album/*'); await g.getByTestId('carta').waitFor(); return (await album(g)) === antes; });
    await paso('filtrar', async () => { await boton(g, 'Filtros').click(); await boton(g, 'Busca marca').click(); await g.waitForTimeout(400); await foto(g, '05filtros'); await boton(g, 'Aplicar').click(); await ve(g, 'Filtros · 1'); });
    await paso('descartados', async () => { await pestana(g, 'Cuenta'); await boton(g, /Cromos descartados/).click(); await ve(g, 'Vuelve en 100 días'); await g.getByRole('checkbox').first().click(); await boton(g, 'Recuperar 1').click(); await ve(g, 'No has descartado a nadie'); });
  },
  async m_coleccion({ g, paso, espera }) {
    await paso('entrar', () => entra(g, 'lucas'));
    await paso('álbum', async () => { await pestana(g, /Álbum/); await ve(g, 'En pausa'); await g.waitForTimeout(300); await foto(g, '06album'); });
    await paso('perfil y versiones', async () => { await boton(g, 'Ver el perfil de Carla Mendoza').click(); await ve(g, '3 de 6'); await foto(g, '07perfil'); await g.getByText('3 de 6').scrollIntoViewIfNeeded(); await g.waitForTimeout(200); await foto(g, '08versiones'); });
    await paso('compartir', async () => { await boton(g, 'Volver').click(); await boton(g, 'Compartir').click(); await campo(g, 'Usuario de ApexTracker').fill('@marina.quesada'); await boton(g, 'Enviar').click(); await ve(g, /Enviado a @marina.quesada: 4 cromos/); await foto(g, '09compartir'); await boton(g, 'Volver').click(); });
    await paso('buscar y contactar', async () => { await pestana(g, 'Buscar'); await campo(g, 'Buscar por nombre o club').fill('santam'); await espera(async () => (await g.getByRole('button', { name: /^Ver el perfil de/ }).filter({ visible: true }).count()) === 1); await foto(g, '10buscar'); await boton(g, 'Ver el perfil de Bruno Santamaría').click(); await boton(g, 'Proponer un fichaje').click(); await campo(g, 'Tu correo').fill(`m${n}@ejemplo.test`); await foto(g, '11contacto'); await boton(g, 'Enviar mensaje').click(); await ve(g, 'Mensaje enviado'); });
    await paso('guardar desde el perfil', async () => { await boton(g, 'Volver a su perfil').click(); const antes = 5; await boton(g, 'Añadir').click(); await ve(g, 'En tu álbum'); await boton(g, 'Volver').click(); return espera(async () => (await album(g)) === antes + 1); });
    await paso('recibidos', async () => { await pestana(g, 'Cuenta'); await foto(g, '12cuenta'); await boton(g, /Compartidos conmigo/).click(); await boton(g, /Dídac/).click(); await boton(g, /que me faltan|que me falta/).click(); await g.waitForTimeout(600); await foto(g, '13envio'); });
  },
  async m_deportista({ g, paso }) {
    await paso('entrar', () => entra(g, 'marina'));
    await paso('ocultar y mostrar la faceta', async () => { await pestana(g, 'Cuenta'); await ve(g, 'Visible para todos'); await g.waitForTimeout(400); await foto(g, '14faceta'); await g.getByRole('switch').click(); await ve(g, 'Oculto'); await g.getByRole('switch').click(); await ve(g, 'Visible para todos'); });
    await paso('tipo con fechas', async () => { await boton(g, /^Tipo de cromo/).click(); await boton(g, 'Preparándose').click(); await campo(g, 'Competición').fill('Copa Nacional'); await campo(g, 'Empieza el').fill('31022099'); await boton(g, 'Usar «').click(); await ve(g, 'Indica cuándo empieza.'); const d = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10).split('-').reverse().join(''); await campo(g, 'Empieza el').fill(d); await foto(g, '15tipo'); await boton(g, 'Usar «').click(); await ve(g, 'Mi faceta de deportista'); });
    await paso('nuevo tazo', async () => { await boton(g, /^Mis logros/).click(); await boton(g, 'Nuevo logro').click(); await campo(g, 'Logro').fill('Bota de oro'); await boton(g, 'Bronce').click(); await boton(g, 'Estrella').click(); await foto(g, '16nuevo'); await boton(g, 'Añadir a mis logros').click(); await ve(g, 'Bota de oro'); await g.waitForTimeout(400); await foto(g, '17logros'); await boton(g, 'Volver').click(); });
    await paso('editar', async () => { await boton(g, /^Editar mi cromo/).click(); await campo(g, 'Tu frase').fill('Siempre hacia delante'); await boton(g, 'Azul').click(); await foto(g, '18editor'); await boton(g, 'Guardar mi cromo').click(); await ve(g, 'Tu cromo está publicado.'); });
    await paso('subir y quitar la foto', async () => { const [f] = await Promise.all([g.waitForEvent('filechooser'), boton(g, 'Subir una foto').click()]); await f.setFiles(fileURLToPath(new URL('../apps/movil/assets/icon.png', import.meta.url))); await boton(g, 'Cambiar foto').waitFor(); await boton(g, 'Usar mi retrato').click(); await boton(g, 'Subir una foto').waitFor(); });
    await paso('perfil propio', async () => { await boton(g, /^Ver mi perfil/).click(); await ve(g, 'Siempre hacia delante'); await ve(g, 'Copa Nacional'); await g.waitForTimeout(300); await foto(g, '19propio'); });
  },
  async m_alta({ g, paso }) {
    await paso('registro', () => registra(g, `a${n}`));
    await paso('alta de deportista', async () => { await pestana(g, 'Cuenta'); await foto(g, '20compites'); await boton(g, 'Crear mi cromo').click(); await boton(g, /^Deporte:/).click(); await boton(g, 'Rugby').click(); await campo(g, 'Posición o prueba').fill('Ala'); await campo(g, 'Club o equipo').fill('CR Olivar'); await campo(g, 'Dorsal').fill('14'); await foto(g, '21alta'); await campo(g, 'Fecha de nacimiento').fill('03042001'); await boton(g, 'Publicar mi cromo').click(); await boton(g, 'Guardar mi cromo').waitFor(); });
    await paso('cerrar sesión', async () => { await boton(g, 'Volver').click(); await boton(g, 'Cerrar sesión').click(); await ve(g, /caben en un álbum/); });
  },
});

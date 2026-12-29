<div align="center">

# ApexTracker

**El álbum de cromos de los deportistas profesionales.**<br>
Abre un sobre, guarda los cromos que te gusten y sigue la temporada de cada deportista, en la web y en el móvil.

![TypeScript](https://img.shields.io/badge/TypeScript-6-1746D1?logo=typescript&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-14141E?logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-SDK_58-14141E?logo=expo&logoColor=white)
![React](https://img.shields.io/badge/React-19-14141E?logo=react&logoColor=61DAFB)
![Fastify](https://img.shields.io/badge/Fastify-5-14141E?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql&logoColor=white)

<img src="docs/capturas/portada.jpg" width="100%" alt="Cinco pantallas de ApexTracker: un cromo en su sobre, su reverso, el álbum, un perfil y los seis tipos de cromo">

</div>

## Qué es

Fuera de los deportes con más audiencia, un profesional tiene pocos sitios donde enseñar su carrera, y a quien le gusta el deporte le cuesta descubrir a gente nueva. ApexTracker convierte la ficha de cada deportista en un cromo coleccionable, con su trayectoria, sus vídeos, sus logros y una forma directa de contactar.

Una misma cuenta sirve para coleccionar y, si compites, para tener tu propio cromo.

## Contenido

- [Inicio rápido](#inicio-rápido)
- [Funciones](#funciones)
- [Capturas](#capturas)
- [Arquitectura](#arquitectura)
- [Desarrollo](#desarrollo)
- [Configuración](#configuración)
- [Pruebas](#pruebas)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Publicación](#publicación)
- [Estado y próximos pasos](#estado-y-próximos-pasos)

## Inicio rápido

Solo necesitas Git y Docker con Compose 2.

```bash
git clone https://github.com/alejandroarroyoloaisa/apextracker.git
cd apextracker
docker compose --profile completo up -d --build --wait
docker compose exec app node demo/cargar.ts
```

Abre http://localhost:4000 y entra con una de las cuentas de demostración. La contraseña de ambas es `apextracker`.

| Correo | Qué enseña |
| --- | --- |
| `lucas@demo.apextracker.test` | Colecciona, sin faceta de deportista |
| `marina@demo.apextracker.test` | Deportista que también colecciona |

Los correos que envía la aplicación se leen en http://localhost:8026. Para pararlo todo sin perder los datos:

```bash
docker compose --profile completo down
```

Para la app móvil, el entorno de desarrollo y la publicación en internet, sigue [INSTALL.md](INSTALL.md).

## Funciones

- **Descubrir.** Un mazo aleatorio con filtros. A la derecha, el cromo va al álbum; a la izquierda, no vuelve a salir en 100 días. Se puede deshacer.
- **Buscar.** Lista por nombre o club, con los mismos filtros. Funciona sin cuenta y no le afectan los descartes.
- **Álbum.** Se comparte entero o por cromos, con otra persona de ApexTracker o mediante un enlace.
- **Descartados.** Lista con los días que faltan para que vuelva cada cromo. Se recuperan uno, varios o todos.
- **Contacto.** Un único mensaje. El deportista lo recibe por correo y contesta desde ahí.
- **Cuenta única.** Todas empiezan igual. La faceta de deportista se activa y se oculta sin perder nada.

### Tipos de cromo

El aspecto del cromo cuenta en qué momento está el deportista.

| Tipo | Cuándo se usa | Cambio automático |
| --- | --- | --- |
| En temporada | Compite con normalidad | No |
| Busca equipo | Quiere fichar | No |
| Busca marca | Quiere patrocinio | No |
| Preparándose | Tiene una prueba con fecha; el boceto se colorea según se acerca | El día de la prueba pasa a Compitiendo |
| Compitiendo | Está en plena competición | Al terminar vuelve a En temporada |
| Acaba de ganar | Celebra un título | A los 30 días vuelve a En temporada |

El álbum conserva una versión de cada tipo que ha tenido el cromo mientras estaba guardado. Los logros son **tazos**: el deportista los declara y elige hasta tres para enseñarlos junto a su cromo. ApexTracker no los verifica.

## Capturas

**Coleccionar:** filtros, búsqueda, compartir el álbum, descartados y contacto.

<img src="docs/capturas/coleccion.jpg" width="100%" alt="Pantallas de filtros, búsqueda, compartir, descartados y contacto">

**Ser deportista:** la faceta dentro de la cuenta, el editor del cromo, sus tipos y los tazos.

<img src="docs/capturas/deportista.jpg" width="100%" alt="Pantallas de cuenta, mi cromo, tipo de cromo y mis logros">

**En pantalla grande:** Descubrir y el álbum.

<table>
<tr>
<td width="50%"><img src="docs/capturas/web-descubrir.jpg" alt="Descubrir en un ordenador"></td>
<td width="50%"><img src="docs/capturas/web-album.jpg" alt="Álbum en un ordenador"></td>
</tr>
</table>

Las capturas son de la web, en tamaño móvil y de escritorio. La app tiene las mismas pantallas.

## Arquitectura

```mermaid
flowchart LR
  movil["App móvil<br>React Native y Expo"] --> api["API<br>Node y Fastify"]
  web["Web<br>React y Vite"] --> api
  api --> bd[("PostgreSQL")]
  api --> archivos[("Fotos y vídeos")]
  api --> correo["Servidor de correo"]
  comun["Paquete común<br>TypeScript"] -.-> movil
  comun -.-> web
  comun -.-> api
```

```
apextracker/
├── apps/
│   ├── api/          API con Fastify y SQL propio, migraciones, pruebas y datos de demostración
│   ├── movil/        App con React Native, Expo y React Navigation
│   └── web/          Web con React, Vite y React Router
├── packages/
│   └── comun/        Reglas, validación con Zod, cliente de la API, estado y dibujo de los cromos
├── pruebas/          Recorridos automáticos con navegador
├── docker-compose.yml
└── render.yaml       Publicación en Render
```

### Detalles técnicos

- **Un solo dibujo.** Los cromos y los tazos se generan como SVG en [svg.ts](packages/comun/src/svg.ts). La web y la app enseñan lo mismo.
- **Una sola validación.** Los mismos esquemas de Zod comprueban el formulario y la petición. Están en [esquemas.ts](packages/comun/src/esquemas.ts).
- **Tipos que cambian solos.** El tipo de un cromo se calcula al consultarlo, a partir de sus fechas. La regla existe en SQL y en TypeScript, y una prueba comprueba que coinciden.
- **Respuesta inmediata.** Guardar y descartar no esperan a la red. Las decisiones se envían en orden, para que deshacer nunca se adelante a lo que deshace.
- **Mensajes que no se pierden.** Si el servidor de correo falla, el mensaje queda en cola y se reintenta hasta ocho veces.
- **Sin compilar el servidor.** Node ejecuta directamente el TypeScript de la API.

## Desarrollo

Necesitas Node.js 22.18 o posterior y Docker, que aporta PostgreSQL y un buzón de correo local.

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run bd
npm run demo
npm run api
```

La API se queda en marcha en esa terminal. En otra, arranca el cliente que quieras: `npm run web` o `npm run movil`.

| Orden | Qué hace |
| --- | --- |
| `npm run bd` | Arranca PostgreSQL y el buzón de correo |
| `npm run migrar` | Aplica las migraciones pendientes |
| `npm run demo` | Aplica las migraciones y carga los datos de demostración |
| `npm run api` | API en http://localhost:4000 |
| `npm run web` | Web en http://localhost:5173 |
| `npm run movil` | Servidor de Expo para la app |
| `npm run compilar` | Compila la web en `apps/web/dist` |

## Configuración

La API se configura con variables de entorno. [apps/api/.env.example](apps/api/.env.example) trae valores listos para desarrollo.

| Variable | Para qué sirve |
| --- | --- |
| `BD_URL` | Conexión con PostgreSQL. Si falta, se usa `DATABASE_URL` |
| `PUERTO` | Puerto de la API. Si falta, se usa `PORT` y, si no, el 4000 |
| `URL_WEB` | Dirección pública, usada en los enlaces para compartir |
| `ORIGENES` | Otros orígenes de navegador que pueden usar la API, separados por comas |
| `SMTP_URL`, `CORREO_DE` | Servidor de correo y remitente. Sin servidor, los correos salen por la consola |
| `COOKIE_SEGURA` | `si` cuando la web se sirve por HTTPS |
| `TRAS_PROXY` | `si` cuando hay un proxy inverso delante |
| `CARPETA_ARCHIVOS` | Carpeta de fotos y vídeos |
| `ARCHIVOS_EN_BD` | `si` para guardarlos también en PostgreSQL, cuando el alojamiento no conserva el disco |
| `DEMO` | `si` para mantener las cuentas de demostración. Solo en servidores de prueba |

La app usa `EXPO_PUBLIC_API_URL` como dirección de la API. En desarrollo la deduce sola.

## Pruebas

```bash
npm run tipos
npm test
```

`npm test` comprueba las reglas comunes y la API contra un PostgreSQL real, en una base de datos aparte. Necesita `npm run bd`.

Los recorridos manejan la interfaz en Chrome: arrastran cromos, rellenan formularios y suben archivos. Necesitan la API en marcha con `npm run api` y vuelven a cargar los datos de demostración.

```bash
npm run compilar
npm run test:web
npm run test:movil
```

`test:web` prueba la web que sirve la API en el puerto 4000. Si la has compilado con la API ya en marcha, reiníciala antes. `test:movil` prueba la app en su vista previa web, no en un dispositivo.

## Seguridad y privacidad

- Las contraseñas se derivan con scrypt y una sal propia. De los tokens de sesión solo se guarda el resumen SHA-256.
- La web usa una cookie `HttpOnly`. La app guarda su token en el almacén seguro del sistema.
- El acceso, la recuperación de contraseña y los mensajes tienen límite de intentos.
- El correo y la fecha de nacimiento de un deportista no se muestran a otras personas.
- El formato de las fotos y los vídeos se comprueba por su contenido. Al eliminar la cuenta se borran.

Las contraseñas de este repositorio son solo para desarrollo y demostración. Cámbialas antes de publicar un servidor con datos reales, y no cargues en él las cuentas de demostración.

## Publicación

[INSTALL.md](INSTALL.md) explica dos formas:

- **Servicios gratuitos:** Render para la API y la web, Neon para PostgreSQL y Expo para generar un APK de Android. `render.yaml` describe el servicio.
- **Servidor propio:** Docker detrás de un proxy con HTTPS.

## Estado y próximos pasos

La web y la API están completas. La app compila para Android, pero todavía no se ha probado en un teléfono ni en un emulador, y no se ha compilado para iOS.

- [ ] Probar la app en dispositivos Android e iOS.
- [ ] Verificar la identidad de los deportistas y sus logros.
- [ ] Avisar cuando un cromo del álbum cambie de tipo.
- [ ] Guardar los vídeos en un almacenamiento externo.
- [ ] Traducir la interfaz, que hoy está solo en español.

## Datos de demostración

Los deportistas, clubes y competiciones son inventados, y los vídeos son animaciones creadas para el proyecto. Los correos usan el dominio reservado `.test`, que no existe en internet.

## Autor

[Alejandro Arroyo Loaisa](https://github.com/alejandroarroyoloaisa)

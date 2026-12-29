# Instalación de ApexTracker

Hay tres formas de ponerlo en marcha:

- **A. Todo en Docker**, para probar la web sin instalar Node.
- **B. Entorno de desarrollo**, necesario para la app móvil.
- **C. Publicado gratis en internet**, para que otra persona lo pruebe sin instalar nada más que la app.

## Requisitos

| Programa | Versión | Para qué |
| --- | --- | --- |
| Git | Cualquiera reciente | Descargar el código |
| Docker con Compose | 2 o posterior | Formas A y B |
| Node.js | 22.18 o posterior | Formas B y C |
| Expo Go, compatible con Expo SDK 58 | La de la tienda | Probar la app en un teléfono |
| Google Chrome o Chromium | Reciente | Solo para las pruebas con navegador |

Puertos que se usan: 4000 (API), 5173 (web), 8081 (Expo), 5435 (PostgreSQL), 1026 y 8026 (correo).

Descarga el código:

```bash
git clone https://github.com/alejandroarroyoloaisa/apextracker.git
cd apextracker
```

Todas las órdenes se lanzan desde esa carpeta, la que contiene `docker-compose.yml`.

## A. Todo en Docker

```bash
docker compose --profile completo up -d --build --wait
docker compose exec app node demo/cargar.ts
```

Abre http://localhost:4000. Los correos que envía la aplicación se leen en http://localhost:8026.

Para pararlo, conservando los datos:

```bash
docker compose --profile completo down
```

## B. Entorno de desarrollo

### 1. Dependencias y base de datos

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run bd
npm run demo
```

`npm run demo` crea las tablas y carga los datos. Se puede repetir: restaura las cuentas de demostración y no toca las demás.

### 2. API y web

Cada una en su terminal:

```bash
npm run api
```

```bash
npm run web
```

Abre http://localhost:5173. Para comprobar la API, http://localhost:4000/api/salud debe responder `{"ok":true}`.

### 3. App móvil

Con la API en marcha:

```bash
npm run movil
```

- **Teléfono:** conéctalo a la misma red wifi, abre Expo Go y escanea el código QR. La app encuentra la API en el ordenador que ejecuta Expo.
- **Emulador de Android o simulador de iOS:** pulsa `a` o `i` en la terminal de Expo.
- **Navegador:** pulsa `w` para ver la vista previa.

Si la API está en otra dirección, copia `apps/movil/.env.example` como `apps/movil/.env`, escribe ahí `EXPO_PUBLIC_API_URL` y reinicia Expo.

## C. Publicarlo gratis en internet

Deja la web y la API en una dirección pública y genera un APK para instalar la app en Android. Usa los planes gratuitos de Render (API y web), Neon (PostgreSQL) y Expo (APK). Hace falta una cuenta en cada uno y otra en GitHub.

### 1. Tu copia en GitHub

Haz un *fork* de este repositorio y descárgalo:

```bash
git clone https://github.com/TU-USUARIO/apextracker.git
cd apextracker
npm install
```

### 2. Base de datos en Neon

1. Crea un proyecto con PostgreSQL 17 o 18 en una región europea.
2. Enlázalo desde esta carpeta con la CLI de Neon. Guarda la conexión en `.env.local`, que Git ignora:

```bash
npx neon@latest login
npx neon@latest link
```

3. Crea las tablas y carga los datos de demostración:

```bash
npm run demo:neon
```

La cadena de conexión es el valor de `DATABASE_URL` en `.env.local`. Incluye la contraseña: no la subas a GitHub. La API de desarrollo sigue usando el PostgreSQL de Docker.

### 3. API y web en Render

1. En Render, elige **New > Blueprint** y conecta el repositorio. Render lee `render.yaml`.
2. Cuando pida `BD_URL`, pega el valor de `DATABASE_URL`, sin comillas.
3. Al terminar, Render muestra la dirección, parecida a `https://apextracker.onrender.com`. Si el nombre está ocupado, le añade unas letras.
4. Abre `https://TU-DIRECCION/api/salud`: debe responder `{"ok":true}`.

Al arrancar, el servidor aplica las tablas que falten y repone las cuentas de demostración si no están.

### 4. APK para Android

1. En `apps/movil/eas.json`, pon en `EXPO_PUBLIC_API_URL` la dirección de tu servicio de Render, sin barra final.
2. En `apps/movil/app.json`, borra el bloque `extra`: identifica el proyecto de Expo original. EAS creará uno en tu cuenta.
3. Guarda los cambios en Git y genera el APK:

```bash
git commit -am "Dirección del servidor"
cd apps/movil
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

El identificador `test.apextracker.app` de `apps/movil/app.json` sirve para probar. Cámbialo por uno tuyo si vas a distribuir la app.

La primera vez pregunta si crea el proyecto y la clave de firma: responde que sí a las dos. Al acabar da un enlace con el que cualquiera puede instalar la app. Android pedirá permiso para instalar aplicaciones de ese origen.

En iPhone, usa la web: instalar la app exige una cuenta de desarrollador de Apple, que es de pago.

### Límites de esta forma

- El servidor se duerme tras 15 minutos sin visitas. La siguiente carga tarda cerca de un minuto.
- Las fotos y los vídeos se guardan en la base de datos: 20 MB por vídeo y 400 MB en total.
- Render bloquea los puertos de correo 25, 465 y 587. Sin `SMTP_URL` no sale ningún correo: ni los mensajes a deportistas ni los códigos para recuperar la contraseña. Para enviarlos, usa un proveedor que admita otro puerto, por ejemplo el 2525, y añade `SMTP_URL` y `CORREO_DE` en Render.
- Las contraseñas de demostración son públicas. Si alguien borra la cuenta de Lucas o la de Marina, el servidor repone todos los datos de demostración en unos diez minutos.

Para restaurarlos a mano desde tu ordenador:

```bash
npm run demo:neon
```

## Cuentas de demostración

La contraseña de todas es `apextracker`.

| Correo | Qué enseña |
| --- | --- |
| `lucas@demo.apextracker.test` | Coleccionista sin faceta de deportista, con álbum, descartes y un álbum recibido |
| `marina@demo.apextracker.test` | Deportista que también colecciona |

## Comprobar que todo funciona

```bash
npm run tipos
npm test
```

Los recorridos con navegador necesitan la API en marcha:

```bash
npm run compilar
npm run test:web
npm run test:movil
```

Si Chrome no está en una ruta habitual, indícala con la variable `CHROME`.

## Publicarlo en un servidor propio

1. Pon delante un proxy con HTTPS (Caddy, nginx o Traefik) que envíe el tráfico al puerto 4000.
2. Cambia estas variables del servicio `app`:

| Variable | Valor |
| --- | --- |
| `BD_CLAVE` | Una contraseña propia para PostgreSQL, definida antes del primer arranque |
| `URL_WEB` | La dirección pública, por ejemplo `https://apextracker.ejemplo.es` |
| `COOKIE_SEGURA` | `si` |
| `TRAS_PROXY` | `si`, para que el límite de peticiones cuente por visitante |
| `SMTP_URL` | Tu servidor de correo, por ejemplo `smtps://usuario:clave@correo.ejemplo.es` |
| `CORREO_DE` | El remitente, por ejemplo `ApexTracker <hola@ejemplo.es>` |

   Escríbelas en un archivo `.env` junto a `docker-compose.yml`.
3. No cargues los datos de demostración: sus contraseñas son públicas.
4. Haz copia de los volúmenes `apextracker_bd` (datos) y `apextracker_archivos` (fotos y vídeos).

Para generar los instalables de la app, cambia el identificador `test.apextracker.app` de `apps/movil/app.json` por uno tuyo, define `EXPO_PUBLIC_API_URL` con la dirección HTTPS y sigue la guía de EAS Build de Expo. Hace falta HTTPS: Android e iOS bloquean por defecto las conexiones sin cifrar en las versiones instalables.

## Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `port is already allocated` | Otro programa usa ese puerto. Cámbialo en `docker-compose.yml` y, si es el 5435 o el 1026, también en `apps/api/.env`. |
| La app dice que no hay conexión | Comprueba que el teléfono está en la misma red y que el cortafuegos permite el puerto 4000. Abre `http://IP-DEL-ORDENADOR:4000/api/salud` en el teléfono. |
| Expo Go avisa de una versión incompatible | Actualiza Expo Go. Si sigue igual, usa un emulador: Expo instala en él la versión adecuada. |
| Node muestra `Unknown file extension ".ts"` | Tu versión de Node es anterior a la 22.18. |
| No llega ningún correo | En desarrollo no salen a internet: míralos en http://localhost:8026. |
| La web o la app publicadas tardan mucho en abrir | El servidor gratuito estaba dormido. Espera un minuto. |
| Los enlaces compartidos no abren desde otro equipo | Apuntan a `URL_WEB`. Pon ahí una dirección accesible desde ese equipo. |

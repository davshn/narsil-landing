---
title: La ventana
description: 'Cómo está construida la ventana de Narsil Mastermind: una app de Electron que lee el hub, muestra todas las conversaciones, mantiene la página aislada y se abre en la pantalla en la que trabajas.'
route: mastermind
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/preload.cjs
  - repo: mastermind
    path: app/hub-client.cjs
  - repo: mastermind
    path: app/page-protocol.cjs
  - repo: mastermind
    path: app/daylight.cjs
  - repo: mastermind
    path: app/renderer/app.js
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Qué hace

La ventana es donde ves y decides. Es una app de Electron, en `app/`, y es la única parte de Mastermind con pantalla. Una ventana muestra todas las conversaciones que el hub conoce, con la que más te necesita delante.

El README la describe. El mapa mental en vivo de una sesión va arriba en el centro. Alrededor están los paneles: Brief e Ideas a la izquierda, Conversaciones, Plan y Avisos a la derecha. El chat ocupa el resto del centro. Sobre el mapa aparece una tarjeta por cada permiso o pregunta que te espera. Arriba están los límites del plan, el nivel de Narsil y el estado del hub. La ventana no tiene barra de Archivo, Edición o Ver: el código llama a `Menu.setApplicationMenu(null)`.

Rara vez tienes que abrirla. Una conversación de la app de Claude la abre al empezar, y otra vez en tu primer mensaje, cuando está cerrada y Electron está instalado junto al mod. La ventana corre una sola vez: un segundo arranque "quits at once" (sale de inmediato) (`app.requestSingleInstanceLock()` en `app/main.cjs`).

Cada una de las guías siguientes toma una pieza: el [mapa mental](/es/mods/mastermind/mind-map/), el [chat y los prompts](/es/mods/mastermind/chat-and-prompts/), las [tarjetas](/es/mods/mastermind/permissions-and-questions/), los [paneles de plan y avisos](/es/mods/mastermind/plan-and-warnings/), los [proyectos](/es/mods/mastermind/projects/) y la [voz](/es/mods/mastermind/the-ear/). Esta guía trata de la ventana como programa: sobre qué corre, qué puede hacer y dónde se abre.

## Cómo funciona por dentro

### Solo habla con el hub

La ventana nunca toca una sesión de Claude Code. Todo lo que muestra viene del [hub](/es/mods/mastermind/the-hub/), y todo lo que decides vuelve por el hub: el mod de cada sesión lo lee en su siguiente latido.

La página consulta periódicamente: `app/renderer/app.js` fija `POLL_MS = 1000` para la ronda de sesiones y mapa, y `ASK_POLL_MS = 250` para las preguntas pendientes, "so a permission is read as soon as it arrives" (para que un permiso se lea en cuanto llega). La ventana también late al hub cada 3 segundos (`BEAT_MS` en `app/main.cjs`), que es como el hub sabe que la ventana está abierta. El hub la cuenta como abierta durante 10 segundos tras el último latido.

### Dos mundos: la página y el proceso principal

Electron divide una app en un proceso principal, que tiene Node y el sistema operativo, y una página, que es una página web. La ventana mantiene todo lo delicado en el proceso principal:

- El **proceso principal** lee `hub.json`, guarda el token y la clave de la ventana, ejecuta la terminal y el navegador, copia los adjuntos, lee el registro del proyecto y abre enlaces.
- La **página** (`app/renderer/`) dibuja cosas y no tiene otra manera de hacer nada que pedírselo al proceso principal mediante una corta lista de llamadas con nombre.

La página se crea aislada (sandbox), con aislamiento de contexto activado y la integración de Node desactivada. Eso es `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` en `app/main.cjs`. El preload, `app/preload.cjs`, es la única salida de la página. Su cabecera lo dice: "the page's only way out: the sixteen calls of bridge.cjs, by name, and the voice" (la única salida de la página: las dieciséis llamadas de bridge.cjs, por nombre, y la voz). La página nunca guarda el token, la clave de Gemini ni la de Fish Audio; la cabecera añade "the token, the Gemini and Fish Audio keys and every check stay in the main process" (el token, las claves de Gemini y de Fish Audio y cada comprobación se quedan en el proceso principal).

Cada llamada es una línea en el preload:

```js
const call =
  (name) =>
  (...args) =>
    ipcRenderer.invoke(`hub:${name}`, ...args)
```

y el proceso principal comprueba cada llamada antes de pasarla. El README enumera lo que eso significa en la práctica: una respuesta es exactamente un permitir, un denegar con un motivo opcional, o respuestas de texto; `project` toma solo un id de sesión, nunca una ruta; la carpeta de una sesión se usa solo cuando es una carpeta de esta máquina, con su unidad, "never a network share, to whose server Windows would send your credentials" (nunca un recurso de red, a cuyo servidor Windows enviaría tus credenciales).

### Una página servida desde su propio esquema

Una versión temprana cargaba la página desde `file:`. Eso dejaba que el `script-src 'self'` de la página aceptara cualquier script del disco. `app/page-protocol.cjs` lo arregla: la página se sirve bajo `mastermind://app/`, y el manejador entrega solo los archivos de `app/renderer` y de xterm, por tipo de archivo. El comentario del archivo da la razón: "under this scheme 'self' is only what is served here" (bajo este esquema 'self' es solo lo que se sirve aquí). El commit es `3f5c14b` (2026-12-13), "fix(app): serve the window's page from a scheme of its own, not from file:" (servir la página de la ventana desde un esquema propio, no desde file:).

### Cómo encuentra la ventana al hub

`app/hub-client.cjs` lee `hub.json`, el archivo que el hub escribe con su puerto y su token, en cada petición. Un hub que se reinició con un puerto o token nuevos se encuentra sin reiniciar la ventana. El cliente envía el token en `x-mastermind-token` y, cuando la tiene, la clave de la ventana en `x-mastermind-window`. El README añade que la ventana "sends the token to a new port only after it answered `/health` as the hub" (envía el token a un puerto nuevo solo después de que haya respondido a `/health` como el hub).

La ventana crea su clave una sola vez y la guarda cifrada para tu usuario de Windows, con el `safeStorage` de Electron, en un archivo llamado `window-key`. Donde el sistema no puede cifrar, la clave no se guarda y dura lo que dura la ventana. Si otro programa registró una clave antes, la ventana lo dice y solo puede leer hasta que el hub se reinicie.

### Dónde se abre

La ventana se abre maximizada en la pantalla en la que está la app de escritorio de Claude. `app/claude-screen.ps1` lee dónde está la ventana de Claude, en píxeles físicos, y la ventana se abre en la pantalla más cercana. Si Claude está minimizada o no abierta, o el localizador tarda más de 4 segundos, se abre en la pantalla que hay bajo el ratón. La ventana tiene su propia entrada en la barra de tareas, fijada con `app.setAppUserModelId('narsil-mastermind')`, de modo que Windows muestra la cara de Narsil como icono y no la de Electron.

### Clara de día, oscura de noche

De las 6:00 a las 18:00 por el reloj del PC la ventana es clara, y el resto del día oscura. `app/daylight.cjs` son unas pocas líneas:

```js
/** Day runs from 6:00 until 18:00. */
const isDay = (hour) => hour >= 6 && hour < 18
```

Fija `nativeTheme.themeSource` y vuelve a comprobar cada minuto, así que los estilos, el mapa y Narsil la siguen. El comentario del archivo dice que la regla es la de narsil-skin, y que las dos deben cambiar juntas "or the Narsils stop switching as one" (o los Narsil dejan de cambiar a la vez). `MASTERMIND_THEME=light` o `dark` fija un solo esquema, para capturas de pantalla.

### Cómo la levanta el mod

El mod, no el usuario, arranca la ventana. `hooks/window.ts` tiene tres funciones pequeñas:

- `isWindowOpen` consulta `GET /window` del hub, que dice si la ventana latió hace poco.
- `openWindow` arranca Electron con el `Start-Process` de PowerShell, desde `app\node_modules\electron\dist\electron.exe` bajo la carpeta del plugin, y no hace nada si ese archivo no existe o el sistema no es Windows.
- `showWindow` le pide al hub que enfoque esta conversación (`POST /focus`), y luego arranca la ventana si está cerrada. Una ventana abierta pasa al frente en esa conversación, y una cerrada se abre en ella.

El modo idea y el modo orquestador llaman a `showWindow`, por eso `/idea` y `/orquestar` levantan la ventana.

## Constrúyelo con Claude

El ejercicio: una ventana de Electron que lee un servidor local a través de un preload cerrado. Ese es el patrón que importa aquí, más que cualquier panel.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En una carpeta `app/` de mi proyecto, crea una pequeña app de Electron (CommonJS, `main.cjs`, `preload.cjs`, `renderer/index.html`, `renderer/app.js`). La ventana debe usar `sandbox: true`, `contextIsolation: true` y `nodeIntegration: false`, y no tener menú. La página no puede cargarse desde `file:`: sirve `renderer/` bajo un esquema propio `myapp://app/` con un manejador que solo devuelva archivos dentro de `renderer/`, por extensión. La página recibe exactamente dos llamadas del preload: `sessions()` y `reply(id, decision)`, cada una por `ipcRenderer.invoke`, y el proceso principal valida que `decision` sea `'allow'` o `'deny'` antes que nada. El proceso principal lee `hub.json` (`{ port, token }`) de `%LOCALAPPDATA%\my-hub` en cada petición y habla con `http://127.0.0.1:<port>`; la página nunca ve el token. La página consulta `sessions()` una vez por segundo y dibuja una lista. Permite una sola instancia de la app. No inventes opciones de Electron: consulta la documentación de Electron para `protocol.handle`, `safeStorage` y `requestSingleInstanceLock`.

### Qué revisar en la respuesta de Claude

1. Las tres preferencias web están fijadas exactamente como se pidió, y el preload usa `contextBridge.exposeInMainWorld`, no una asignación global.
2. El preload expone solo llamadas con nombre. No debe exponer `ipcRenderer` mismo.
3. El manejador del esquema rechaza las rutas que salen de `renderer/`, incluidos los segmentos `..`.
4. El token se lee en el proceso principal y no aparece nunca en ningún archivo bajo `renderer/`.
5. El proceso principal valida el argumento de cada llamada, no solo la página.
6. Un segundo arranque sale, y la app no se cae cuando falta `hub.json`.

Si la respuesta expone una función genérica de "invocar cualquier canal", pide que se reemplace por llamadas fijas.

### Cómo lo pidió el autor

Esta sí quedó registrada. La ventana viene de la idea del concepto en `docs/project/PROJECT.md` (id `dzdprx`, marcada como hecha):

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

El paso 4 del plan lo ordena: "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo".

El registro de tareas `odd/tasks/window.md` registra la elección del autor sobre cómo responder a un permiso, como su spec S3:

> "Mostrarlos con botones (Recomendado)"

Esa opción, en palabras del registro, era: la ventana muestra cada permiso, entero, y cada pregunta con sus opciones, y respondes con un clic ahí. La entrada L1 del registro recoge al autor empezando el paso con "Paso 4".

Dos cosas cambiaron después, y el README muestra el estado posterior: la espera de 30 segundos de esa opción ya no existe (el mod espera sin límite mientras la ventana está abierta, desde el commit `c246f4b`, 2026-12-06), y la suposición de "solo tema oscuro" pasó a ser clara de día y oscura de noche, con la idea `saqezp` de `PROJECT.md`: "Ventana clara de día y oscura de noche, como todos los Narsil (claro de 6:00 a 18:00 por el reloj del PC)".

#### Reconstrucción a partir del historial de commits

La ventana llegó en un pull request de varios commits (2026-12-03), según `git log -- app/`: `c704f41` "feat(app): reach the hub from the main process and beat while the window is open" (llegar al hub desde el proceso principal y latir mientras la ventana está abierta), `008f509` "feat(window): port narsil-check's mind map drawing and board" (portar el dibujo y el tablero del mapa mental de narsil-check), `ee6a73e` "feat(window): lay out the concept around the live map and chat" (disponer el concepto alrededor del mapa en vivo y el chat) y `9a436bc` "feat(window): answer permissions and questions with a click" (responder permisos y preguntas con un clic). Su endurecimiento vino después: `3f5c14b` (el esquema propio de la página) y `5d443e4` (2026-12-13), "fix: take a reply or a message for a session only with the window's own key" (tomar una respuesta o un mensaje para una sesión solo con la clave propia de la ventana).

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). La salida de la página, de `app/preload.cjs`:

```js
const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = name => (...args) => ipcRenderer.invoke(`hub:${name}`, ...args)

contextBridge.exposeInMainWorld('mastermind', {
  sessions: call('sessions'),
  events: call('events'),
  chat: call('chat'),
  asks: call('asks'),
  prompt: call('prompt'),
  decide: call('decide'),
  reply: call('reply'),
  ...
```

Cómo le pide el mod a la ventana que muestre una conversación, de `hooks/window.ts`:

```ts
export async function showWindow($: EngineInterface): Promise<Shown> {
  const sessionId = await hostSessionId($)
  if (sessionId && (await ensureHub($).catch(() => false))) {
    await hubFetch($, '/focus', { method: 'POST', body: { sessionId } })
  }
  if (await isWindowOpen($)) return 'open'
  return (await openWindow($).catch(() => false)) ? 'opening' : 'closed'
}
```

Y la regla de una sola instancia de la ventana, de `app/main.cjs`:

```js
if (!app.requestSingleInstanceLock()) app.quit()
```

## Errores comunes y cómo probarlo

- **Desactivar el aislamiento para simplificar la página.** Sin `sandbox` ni `contextIsolation`, una página que muestra el texto de Claude podría llegar a Node. Mantén el preload estrecho.
- **Poner el token en la página.** Léelo en el proceso principal y envíalo desde ahí.
- **Cargar la página desde `file:`.** Su `'self'` es todo el disco. Usa un esquema propio.
- **Abrir una segunda copia.** Dos ventanas responderían ambas a los permisos. Toma el bloqueo de instancia única.
- **Creer que la ventana debe seguir abierta para que el trabajo continúe.** No. Mientras está cerrada, los permisos y las preguntas van al aviso habitual, y las sesiones siguen corriendo.
- **Arrancarla con el mod sin Electron instalado al lado.** `openWindow` devuelve falso sin `app\node_modules\electron\dist\electron.exe`. Ejecuta `npm install` en `app/`.

Para probarlo: la ventana tiene su propio conjunto de pruebas, `node --test --test-timeout=8000 app/test/*.test.mjs`. Cubre, entre otras, `app/test/hub-client.test.mjs` para el cliente del hub y `app/test/daylight.test.mjs` para la regla de claro y oscuro. Para una comprobación rápida a ojo, abre la ventana y mira el estado del hub arriba: dice si la ventana llega al hub. `MASTERMIND_THEME=dark` muestra el esquema nocturno durante el día.

## Para ir más lejos

- `app/main.cjs` documenta `MASTERMIND_SCREENSHOT=<file.png>`: la ventana se dibuja, guarda la imagen y sale, tras `MASTERMIND_SCREENSHOT_DELAY_MS` (por defecto 3000). Es una forma cómoda de probar la disposición sin mirarla.
- Lee `app/renderer/app.js` para ver cómo decide la página qué sesión mostrar: se abre en la que más te necesita y cambia solo cuando eliges otra o la pides por voz.
- La [guía siguiente](/es/mods/mastermind/mind-map/) toma el centro de la ventana: el mapa y sus estaciones.

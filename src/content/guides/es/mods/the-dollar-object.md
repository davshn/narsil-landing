---
title: El objeto $
description: Las áreas de la interfaz del motor que recibe cada hook, con sus firmas reales y dónde usa cada una Narsil Mastermind.
route: mods
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: types/index.d.ts
---

## Qué hace

Cada hook recibe `$`, la interfaz del motor. Un mod no tiene Node ni navegador, así que `$` es su única forma de llegar al exterior: la pantalla, sus datos guardados, el reloj, la red, los procesos, los archivos, la sesión, el modelo, las herramientas y los comandos.

Esta guía es un mapa de `$`. Muestra qué hace cada área, para que puedas pedirle a Claude lo correcto y reconocer una llamada que no existe. Cada método aparece con su firma tal como la declara Claude Code 2.1.332, y con el lugar donde lo usa Narsil Mastermind.

`$` tiene más de lo que aparece aquí (temas, ajustes, agentes, telemetría y otros). El archivo de declaraciones, `claude-code.d.ts`, documenta cada sustantivo y cada método con su comentario de documentación y un ejemplo.

## Cómo funciona por dentro

Cada método de `$` es una llamada a través del host: se lanza como un evento, de modo que los hooks de otros plugins pueden verla, reescribirla o rechazarla, y casi todos los métodos devuelven una promesa. Los tipos vienen del módulo `claude-code`:

```ts
import type { EngineInterface } from 'claude-code'
```

Una función auxiliar que recibe `$: EngineInterface` puede hacer las mismas llamadas que un hook.

| Área        | Para qué sirve                                                                                                | Se usa en Narsil Mastermind                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `$.ui`      | Toasts, notificaciones, líneas de registro, la barra de estado, paneles, el portapapeles, tablas de elementos | no lo usa Narsil Mastermind                                         |
| `$.store`   | Datos JSON que se conservan entre sesiones                                                                    | `hooks/hub.ts`, `hooks/register.tsx`                                |
| `$.state`   | Valores con nombre para la sesión, que se leen al dibujar                                                     | mediante `atom`, `read`, `update`: `hooks/work/register.ts` y otros |
| `$.clock`   | La hora y los temporizadores                                                                                  | `hooks/register.tsx`, `hooks/hub.ts`                                |
| `$.process` | Comandos en el host                                                                                           | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`             |
| `$.http`    | Peticiones de red a través del host                                                                           | `hooks/hub.ts`                                                      |
| `$.fs`      | Archivos                                                                                                      | `hooks/idea/register.ts`, `hooks/window.ts`                         |
| `$.session` | El directorio, el id, el uso y las superficies de la sesión                                                   | `hooks/register.tsx`, `hooks/idea/register.ts`                      |
| `$.model`   | Completados puntuales                                                                                         | `hooks/register.tsx`, `hooks/suggest.ts`                            |
| `$.tool`    | Herramientas que el modelo puede llamar                                                                       | `hooks/work/register.ts`, `hooks/boss/register.ts` y otros          |
| `$.command` | Comandos de barra                                                                                             | `hooks/register.tsx`                                                |
| `$.mcp`     | Llamadas a las herramientas de un servidor MCP conectado                                                      | no lo usa Narsil Mastermind                                         |
| `$.prompt`  | El cuadro del prompt y el envío de prompts                                                                    | `hooks/register.tsx`, `hooks/idea/register.ts`                      |
| `$.audio`   | Voz y sonido                                                                                                  | no lo usa Narsil Mastermind                                         |
| `$.env`     | Variables de entorno                                                                                          | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`             |
| `$.plugin`  | El nombre y la carpeta del propio plugin                                                                      | `hooks/hub.ts`, `hooks/window.ts`                                   |

## Constrúyelo con Claude

No necesitas aprenderte `$` de memoria. Lo que ayuda es saber qué hace cada área, para describir tu idea en esos términos y detectar una llamada que no existe. Una buena forma de trabajar es pedirle a Claude un plan antes del código:

> Usando la skill plugin-authoring, quiero que mi mod de Claude Code `greeter` cuente cuántas sesiones he empezado, conserve ese número entre sesiones, lo muestre en un toast cuando empieza una sesión y responda a un comando `/greeter` con el mismo número. Primero dime qué áreas de `$` usarías para cada parte y por qué. Después escribe el código, comprobando cada llamada con `claude-code.d.ts`.

El paso del plan importa. Si Claude dice que guardará el número en `$.state`, ya sabes que algo va mal: `$.state` termina con la sesión, y `$.store` es el que perdura. Detectarlo en una frase cuesta menos que encontrarlo después en el código.

Cuando Claude escriba el código, comprueba:

1. Cada llamada a `$` aparece en la tabla de arriba o en `claude-code.d.ts`. Si no encuentras una llamada, pregúntale a Claude dónde está declarada.
2. El número se lee y se escribe con `$.store.get` y `$.store.set`.
3. El comando se registra con `$.command.register` en `session.start` y se responde en un hook `command.run`.
4. Las llamadas que pueden fallar tienen un `.catch`, o se comprueba su resultado (`isSent`, `isAnswered` y similares).

## Entiende cada área, con ejemplos

Cada área de abajo tiene unas pocas líneas escritas como las escribiría Claude, y lo que devuelve cada método. No necesitas memorizarlas: úsalas para reconocer lo que escribe Claude y para pedir lo correcto.

### $.ui: lo que ve la persona

```ts
$.ui.toast('Saved 3 notes')
$.ui.log('greeter: cache warmed', { to: 'debug' })
$.ui.status('greeter: 2 tool calls')
$.ui.status(undefined)

const sent = await $.ui.notify('Tests passed', { title: 'greeter' })
if (!sent.isSent) $.ui.log(`no notification: ${sent.reason}`)

const opened = await $.ui.open({ id: 'notes', title: 'Notes' })
if (!opened.isPlaced) $.ui.log(`pane waits: ${opened.reason}`)
```

- `toast(text, options?)` muestra un recuadro pequeño durante unos segundos (`timeoutMs`, 4000 por defecto). No toca la transcripción ni el modelo.
- `log(text, options?)` añade a la transcripción una línea atenuada que el modelo no lee o, con `{ to: 'debug' }`, escribe solo en el registro de depuración.
- `status(text | undefined)` fija una línea para este plugin bajo el prompt; `undefined` la quita.
- `notify(text, options?)` lanza una notificación nativa por el canal propio de la persona y se resuelve con `{ isSent: true, channel }` o `{ isSent: false, reason }`.
- `open(pane)` abre un panel que el plugin dibuja después con un hook `ui.render` sobre `{ component: 'Pane' }`. Se resuelve con `{ isPlaced: true }` o `{ isPlaced: false, reason }`.
- `copy({ text, surface })` pone texto en el portapapeles de la superficie indicada y se resuelve con `{ isCopied: true }` o `{ isCopied: false, reason }`. Un manejador de pulsación pasa `e.surface`.
- `resolve(e)` devuelve la tabla de elementos (`Box`, `Text`, `Button` y otros) de la superficie en la que dibuja un hook `ui.render`. La guía "Superficies" lo explica.

Narsil Mastermind no llama a `$.ui` en absoluto: muestra su interfaz en su propia ventana de Electron, no en las superficies de Claude Code (mira "Superficies"). Todos los ejemplos de esta sección siguen los ejemplos del archivo de declaraciones.

### $.store: datos entre sesiones

```ts
const runs = Number((await $.store.get('runs')) ?? 0) + 1
await $.store.set('runs', runs)

const old = (await $.store.keys()).filter((key) => key.startsWith('day:'))
for (const key of old) await $.store.delete(key)
```

- `get(key)` se resuelve con el valor o con `undefined`. Su tipo es `unknown`, así que compruébalo o conviértelo.
- `set(key, value)` guarda datos JSON. Un `Date` vuelve como su cadena ISO y un campo `undefined` se descarta. Rechaza una función, un ciclo o un almacén de más de 4 MiB de JSON en total.
- `keys()` se resuelve con todas las claves en orden de inserción; `delete(key)` elimina una.

El almacén es un archivo JSON propio del plugin dentro del directorio de configuración de Claude Code del usuario. Narsil Mastermind guarda ahí dos cosas: el token con el que se firma su hub y los puntos de experiencia de Narsil. En `hooks/hub.ts`, `hubToken` lee el token guardado con `$.store.get('hubToken')` y, cuando no hay ninguno, reclama uno con `$.store.set('hubToken', id, { ifVersion: 0 })` para que dos sesiones que arrancan a la vez acaben con el mismo token; `set` se resuelve con `{ isSet }`, y `ifVersion: 0` escribe solo mientras la clave no existe. En `hooks/register.tsx`, `session.start` restaura los puntos con `$.store.get`. Narsil Mastermind no llama a `$.store.keys()` ni a `$.store.delete()`.

### $.state: valores para dibujar

`$.state` guarda valores con nombre para la sesión. Sobreviven a una recarga en caliente del código del mod, y un hook `ui.render` que lee uno se vuelve a dibujar cuando cambia, sin llamar a `$.ui.invalidate`. Cada valor se declara en el contrato del mod (`types/index.d.ts`) dentro de `PluginState`.

Las llamadas directas reciben una referencia cuyos `plugin` y `key` son literales:

```ts
const ref = { plugin: 'greeter', key: 'calls' } as const

const held = await $.state.get(ref)
await $.state.set(ref, (held.value ?? 0) + 1, { ifVersion: held.version })
```

`get` se resuelve con `{ value, version }` (`undefined` en la versión 0 si nunca se escribió). `set` con `ifVersion` escribe solo mientras el valor siga en esa versión. Narsil Mastermind usa en su lugar las funciones auxiliares de `claude-code`, que hacen esto por ti:

```ts
import { atom, read, update } from 'claude-code'

const calls = atom({ plugin: 'greeter', key: 'calls' } as const, 0)

const now = await read($, calls)
await update($, calls, (n) => n + 1)
```

La diferencia que importa: `$.state` dura lo que la sesión y `$.store` dura entre sesiones. Para conservar un valor de estado cuando termina la sesión, escríbelo también en `$.store`. Un hook de dibujo nunca escribe estado (`$.state.set` mientras se dibuja se rechaza); escribe desde un manejador de pulsación o desde otro evento. Narsil Mastermind declara todo su estado en `types/index.d.ts` dentro de `PluginState['narsil-mastermind']` (`idea`, `boss`, `work` y `proposals`) y crea cada valor con `atom` al principio del archivo que lo posee, por ejemplo `hooks/work/register.ts`, con una opción `shape` que nombra la disposición del valor para que una recarga pueda encontrarse con valores que guardó una versión anterior.

### $.clock: la hora y los temporizadores

```ts
const startedAt = await $.clock.now()
await $.clock.sleep(500)

const once = $.clock.after(10_000, () => $.ui.toast('Ten seconds in'))
const tick = $.clock.every(2000, () => $.ui.status('still here'))
once.cancel()
tick.cancel()
```

`now()` se resuelve con los milisegundos desde la época Unix. `sleep(ms, options?)` espera y acepta una `signal`. `after(ms, fn)` y `every(ms, fn)` devuelven un temporizador con `cancel()`. Una recarga en caliente cancela los temporizadores pendientes. Narsil Mastermind arranca su primer informe con `$.clock.after(0, ...)` y un latido cada 5 segundos con `$.clock.every(5000, ...)` en `session.start`, y espera a que su hub se levante con `$.clock.sleep(250)` en `hooks/hub.ts`.

### $.process, $.http, $.env, $.plugin: el host

```ts
const { exitCode, stdout } = await $.process.run(['git', 'status', '--short'], { timeoutMs: 5000 })
const { ok, status, text } = await $.http.fetch('https://example.com/status')
const home = await $.env.get('HOME')
const script = `${$.plugin.root}/scripts/hello.sh`
```

- `process.run(argv, init?)` ejecuta un comando a partir de su vector de argumentos, sin shell, y se resuelve con `{ exitCode, stdout, stderr }` sea cual sea el código de salida. `init` acepta `cwd`, `env`, `stdin` y `timeoutMs` (30 s por defecto).
- `http.fetch(url, init?)` pasa por el host y se resuelve con `{ status, ok, headers, text }`. `init` acepta `method`, `headers`, `body`, `auth` y `socketPath`.
- `env.get(name)` se resuelve con la variable o con `undefined`. El nombre debe ser un literal de cadena, para que la validación pueda listar lo que lee el módulo.
- `plugin.root` es la carpeta del plugin (absoluta) y `plugin.name`, su nombre en el manifiesto. Ambos son cadenas simples, no llamadas.

Narsil Mastermind lee el estado de su repositorio con `gh` y `git` mediante `$.process.run` en `hooks/register.tsx`, y habla con su hub local (`127.0.0.1`, puerto 47290) con `$.http.fetch` en `hooks/hub.ts`. Lee `OS` con `$.env.get` antes de arrancar el hub, y construye la ruta del script del hub a partir de `$.plugin.root`. Un proceso que tiene que sobrevivir a la sesión se arranca desacoplado con el `Start-Process` de PowerShell mediante `$.process.run`, porque un hijo de `$.process.spawn` muere con el mod.

### $.fs: archivos

```ts
const path = `${await $.session.cwd()}/notes.json`
if (await $.fs.exists(path)) {
  const notes = JSON.parse(await $.fs.read(path)) as unknown
  await $.fs.write(path, JSON.stringify(notes, null, 2))
}
const entries = await $.fs.list(await $.session.cwd())
```

`read(path)` se resuelve con el texto (o con los bytes, con `{ as: 'bytes' }`) y se rechaza cuando el archivo no existe o supera los 4 MiB. `write(path, text)` crea el archivo y sus directorios. `exists(path)` y `list(path?)` hacen lo que dicen; cada entrada de `list` tiene `name`, `kind`, `size`, `mtimeMs` e `isLink`. El facilitador de proyectos de Narsil Mastermind, en `hooks/idea/register.ts`, lee y escribe el registro del proyecto `docs/project/project.json` con `$.fs.exists`, `$.fs.read` y `$.fs.write`, en la carpeta de `$.session.root()`.

### $.session: la propia sesión

```ts
const cwd = await $.session.cwd()
const id = await $.session.id()
const usage = await $.session.usage()
const inApp = (await $.session.surfaces()).some((s) => s !== 'terminal')
```

`cwd()` es el directorio en el que se ejecuta la sesión, `id()` su id, `usage()` cuándo empezó y cuánto se ha llenado la ventana de contexto, y `surfaces()` todas las superficies en las que dibuja. Narsil Mastermind lee `cwd()` y `usage()`, y también `$.session.repo()` (si la carpeta está en un repositorio), `$.session.root()` y `$.session.messages()` (para reconstruir su chat tras una recarga); no llama a `id()` ni a `surfaces()`, y toma el id de sesión de la aplicación de escritorio de la variable de entorno `CLAUDE_CODE_HOST_SESSION_ID`.

### $.model: completados

```ts
const reply = await $.model.complete({
  model: 'haiku',
  system: 'Answer in one line.',
  prompt: 'Name a color.',
  maxTokens: 50,
})
const color = reply.isAnswered ? reply.text : `no answer: ${reply.reason}`

const forked = await $.model.fork({ prompt: 'Summarize this session in one sentence.' })
```

`complete` ejecuta un completado sin herramientas y sin historial, y siempre se resuelve con un resultado: `isAnswered` con `text`, o `isAnswered: false` con un `reason`. `fork` ejecuta un completado sin herramientas sobre la propia transcripción de la sesión. Ambos cuentan para el coste de la sesión. Narsil Mastermind usa `$.model.complete` con Haiku para adivinar tu siguiente mensaje (`hooks/suggest.ts`) y para escribir el breve resumen que se lee en voz alta (`hooks/register.tsx`); no llama a `$.model.fork`.

### $.tool y $.command: lo que pueden llamar el modelo y la persona

```tsx
on('session.start', async ($, e, next) => {
  await $.command.register({
    name: 'notes',
    description: 'Show the notes count',
    argumentHint: 'clear',
  })
  await $.tool.register({
    name: 'add_note',
    description: 'Add a note to the list.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  })
  return next(e)
})

on('command.run', { command: 'notes' }, async ($, e) => {
  const count = Number((await $.store.get('count')) ?? 0)
  return { text: e.args.trim() === 'clear' ? 'Cleared.' : `${count} notes` }
})

on('tool.call', { tool: 'mcp__greeter__add_note' }, async ($, e) => {
  const text = (e as unknown as { text?: unknown }).text
  if (typeof text !== 'string') return { deny: 'A note needs text.' }
  return { result: `Added: ${text}` }
})
```

`command.register` declara `/<name>`; un hook `command.run` sobre `{ command: '<name>' }` lo responde con `{ text }`. `tool.register` declara una herramienta llamada `mcp__<plugin>__<name>`; un hook sobre ese nombre la responde, con `{ result }` o `{ deny }`: el archivo de declaraciones dice que se responda desde `tool.run`, que va detrás de la comprobación de permisos, mientras que `tool.call` responde antes de ella. Ambos se registran desde `session.start`. Narsil Mastermind registra sus herramientas así: `hooks/work/register.ts` registra `set_warnings` con `$.tool.register` y `setWarnings` la responde con `{ result }` o `{ deny }`, desde un hook `tool.run` en `hooks/register.tsx`; `hooks/boss/register.ts` registra `orchestrator_mode` del mismo modo. El ejemplo de arriba usa `tool.call` solo para ser corto.

### $.mcp, $.prompt, $.audio

```ts
const result = await $.mcp.call('example-server', 'list_items', { limit: 5 })
await $.prompt.fill({ text: 'Run the tests again' })
await $.prompt.submit({ text: 'List the files changed today' })
await $.audio.speak('Done')
```

- `mcp.call(server, tool, args?)` llama a una herramienta de un servidor MCP conectado con la propia conexión del motor y se resuelve con bloques `content` e `isError`. Narsil Mastermind no usa `$.mcp`.
- `prompt.fill({ text })` pone texto en el cuadro del prompt como borrador. Narsil Mastermind no lo usa.
- `prompt.submit({ text })` pone en cola un prompt que inicia su propio turno cuando la sesión queda inactiva. Narsil Mastermind lo usa para pasarle a la sesión los prompts que dictas en su ventana, y el comando `/idea` del facilitador también lo usa (`hooks/register.tsx`, `hooks/idea/register.ts`).
- `audio.speak(text)` habla con el sintetizador de la plataforma. Narsil Mastermind no lo usa: su voz corre en su propia ventana.

## Errores comunes y cómo probarlo

- **Tratar `$.state` como permanente.** Termina con la sesión. Persiste los datos con `$.store`.
- **Escribir estado mientras se dibuja.** `$.state.set` dentro de un hook `ui.render` se rechaza. Escribe desde `onPress` o desde otro evento.
- **Claves de estado o nombres de variables de entorno calculados.** `plugin` y `key` en una referencia de estado, y el nombre que se pasa a `$.env.get`, deben ser literales en el código fuente.
- **Ignorar la forma de los resultados.** `$.model.complete`, `$.ui.notify`, `$.ui.open` y `$.ui.copy` se resuelven con un resultado que indica si funcionó, en lugar de rechazarse. Comprueba `isAnswered`, `isSent`, `isPlaced` o `isCopied`.
- **Olvidar que las llamadas pueden fallar.** Narsil Mastermind envuelve las llamadas opcionales en `.catch(() => undefined)` para que un fallo no detenga un hook.

`claude plugin validate` lista cada llamada a `$` que hace el módulo (`calls: $.state.get, $.ui.toast, ...`), las claves de estado que lee y escribe y los nombres de variables de entorno que usa. La comprobación de tipos con el archivo de declaraciones detecta un nombre de método o un argumento incorrecto antes de que una sesión cargue el mod.

## Para ir más lejos

- `hooks/register.tsx` de Narsil Mastermind: `session.start` usa `$.command.register`, `$.store.get`, `$.clock.after` y `$.clock.every`, y arranca cada parte con una función que registra sus herramientas.
- `hooks/hub.ts`: `$.store.get` y `$.store.set` con `ifVersion`, `$.http.fetch`, `$.process.run` y `$.env.get` en un solo lugar.
- `hooks/work/register.ts`: `$.tool.register`, `atom`, `read` y `update`, y las respuestas `{ result }` y `{ deny }` de `setWarnings`.
- `types/index.d.ts`: las declaraciones `PluginState` que hay detrás de cada `atom`.

---
title: El mapa mental
description: 'Cómo cada sesión clasifica sus llamadas a herramientas en diez estaciones y envía al hub solo una estación y una etiqueta corta, nunca un comando ni un archivo, para que la ventana lo dibuje.'
route: mastermind
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hooks/map/feed.ts
  - repo: mastermind
    path: hooks/map/stations.ts
  - repo: mastermind
    path: hooks/map/words.ts
  - repo: mastermind
    path: hooks/map/classify.test.ts
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: app/renderer/map/board.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Qué hace

Claude puede trabajar durante minutos y tocar decenas de archivos. El mapa mental responde a "¿qué está haciendo ahora mismo?" con una imagen en lugar de un registro que se desplaza. Está arriba, en el centro de la ventana, sobre el chat, y dibuja la sesión que estás mirando.

El trabajo de Claude cae en diez **estaciones**. La ventana las muestra con nombres en español:

| Estación    | Qué llega ahí                                                                   |
| ----------- | ------------------------------------------------------------------------------- |
| `Tú`        | Tus mensajes, las respuestas de Claude, preguntas y archivos para ti.           |
| `Modelo`    | Cada paso del modelo, un cambio de modelo, una compactación del contexto.       |
| `Memoria`   | Los servidores de memoria que nombres. Vacía por defecto.                       |
| `Archivos`  | Lecturas, ediciones y búsquedas, y comandos de shell que solo tocan archivos.   |
| `Terminal`  | Cualquier otro comando.                                                         |
| `Red`       | Descargas y búsquedas web, comandos de red, la mayoría de las herramientas MCP. |
| `Navegador` | Herramientas de navegador como Claude in Chrome.                                |
| `Agentes`   | Subagentes y trabajo en segundo plano.                                          |
| `Skills`    | Skills, búsqueda de herramientas y el catálogo de plugins.                      |
| `Hooks`     | Un hook que rechazó una llamada, preguntó o tardó un momento.                   |

Alrededor, el README enumera lo que muestra la imagen: pulsos a lo largo de los radios, fallos, subagentes, tareas en segundo plano, el modelo y su paso, un anillo para lo lleno que está el contexto, y Narsil en el núcleo. Su sección se titula `Mapa mental`. La propia Narsil es el tema de [los niveles y el ánimo de Narsil](/es/mods/mastermind/narsil-levels-and-mood/).

Las entradas llevan etiquetas cortas en español: `mensaje nuevo`, `respuesta lista`, `turno interrumpido`, `opus 5.5 · paso 3` (modelo y paso), `compactando el contexto`, `pidió permiso: Bash`.

## Cómo funciona por dentro

El mapa no es una función solo de la ventana. El mod de cada sesión decide qué significa una llamada, y la ventana solo dibuja lo que se le dice. La separación importa para la privacidad, y es la idea principal de esta guía.

### La clasificación corre dentro de la sesión

`hooks/map/classify.ts` toma el nombre y la entrada de una herramienta y devuelve una estación y una etiqueta. Solo ese par sale de la sesión. El README enuncia la regla: el hub recibe "a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only." (una estación y una etiqueta corta (el nombre de un archivo, la descripción que Claude dio a un comando o a un agente, el host de una dirección web), nunca un comando, el contenido de un archivo, un patrón de búsqueda o una consulta; una herramienta MCP muestra solo su nombre.)

El código es algo más exacto que esa frase en dos puntos, así que lee el código:

- La etiqueta de un archivo son las **dos últimas partes** de su ruta, como `src/app.ts` (`lastTwo`).
- Un comando de shell se etiqueta con la `description` que Claude le dio. Sin ella, la etiqueta es solo el nombre del primer comando.

Para una dirección web, `hostOf` conserva el host y descarta todo lo demás: ni usuario, ni contraseña, ni ruta, ni consulta. Una contraseña escrita en un enlace, como `user:pa/ss@host`, se lee como el host `host`. La etiqueta también se limpia de caracteres de control y se corta a 120 caracteres (`clean`).

Un comando de shell va a una estación según lo que ejecuta. El código mira a través de los envoltorios (`bash -c "…"`, `eval`, `find -exec`, `docker exec`), y luego:

1. Un comando de red (`curl`, `gh`, `ssh`, `git push`...) va a `Red`.
2. Una línea hecha solo de comandos de archivos (`cat`, `grep`, `ls`, `rm`...) va a `Archivos`.
3. Todo lo demás va a `Terminal`.

PowerShell tiene sus propias listas de palabras, porque sus comandos tienen otros nombres.

### Las operaciones que recibe el hub

El mod convierte cada evento en una **operación del tablero** y la envía al hub como `POST /sessions/<id>/events`. El README las enumera: `begin`, `finish`, `background`, `settle`, `skill`, `clear-faults`, `agent-done`, `turn-end` y `reset`. Unos ejemplos de `hooks/map/feed.ts`:

- Una llamada a una herramienta abre una entrada con `begin`. Cuando vuelve su respuesta, la entrada se cierra con `finish` como `ok`, `err` o `block`.
- Una llamada que inició una tarea en segundo plano (su respuesta lleva un id de tarea) queda abierta bajo `background`. Cuando llega la notificación de la tarea, `settle` la cierra. Una notificación nunca se cuenta como un mensaje tuyo.
- Un mensaje nuevo tuyo envía `clear-faults`, de modo que lo que salió mal de camino a la última respuesta se olvida, y luego `begin` en `Tú` con `mensaje nuevo`.
- Un turno terminado escribe `respuesta lista` en `Tú`, o `turno interrumpido` como error cuando se detuvo, y envía `turn-end`. Las llamadas que nunca informaron se cierran, y también las tareas en segundo plano que tienen una hora.
- Un paso del modelo escribe `<model> · paso <n>`, y un cambio de modelo se muestra como un cambio como `opus 5.5 → sonnet 5.5`. Cuando termina un paso, el mod lee el porcentaje del contexto a partir del uso de la sesión y lo envía con `finish`: ese es el anillo.
- Un hook que rechazó una llamada escribe `detuvo <tool>` en `Hooks` como un bloqueo. Un hook que preguntó escribe `pidió permiso: <tool>`. Un hook que tardó 400 ms o más escribe `comprobación antes de <tool>`. Las propias palabras del rechazo se quedan fuera, porque pueden repetir el comando entero.

Las operaciones pasan por una cola que envía de una en una, así que el `finish` de una herramienta rápida nunca llega al hub antes que su `begin`. Esperan como mucho 200. El código enuncia una regla más: el envío "never waits on the hub or alters an input, a result or a decision" (nunca espera al hub ni altera una entrada, un resultado o una decisión). El mapa nunca retiene una herramienta.

### Qué guarda el hub y qué dibuja la ventana

El hub guarda solo los campos propios del tablero (`tool`, `id`, `station`, `label`, `from`, `status`, `agentId`, `task`, `mark`, `uncounted`, `model`, `step`, `context`), y descarta cada uno que esté mal formado. Mantiene los 2000 eventos más recientes solo en memoria. La ventana los lee cada segundo y los aplica con `app/renderer/map/board.js`, un tablero por sesión. El tablero conserva las 80 entradas más recientes, hasta 16 más para tareas en segundo plano aún en marcha, y 12 subagentes, y cierra una tarea en segundo plano tras una hora. El dibujo es una simple cadena SVG. Una prueba fija que una etiqueta nunca se convierte en marcado.

Si el hub se reinicia, vuelve a numerar sus eventos desde 1, y la ventana empieza los tableros de nuevo. Una sesión nueva o recargada envía `reset` primero.

### Créditos

El mapa es un port de [lot-map](https://github.com/alexeyw/lot-map), MIT, Copyright (c) 2026 Aleksei Volodin. El aviso viaja con el código en `hooks/map/LICENSE-lot-map.txt` y `app/renderer/map/LICENSE-lot-map.txt`, y los archivos que llevan su código lo dicen en sus cabeceras. Si reutilizas la idea, conserva ese aviso.

## Constrúyelo con Claude

Pídele a Claude la única idea que importa: clasificar en la sesión, enviar solo una estación y una etiqueta. No pidas "una vista en vivo de la sesión" en general, o puede enviar la entrada de la herramienta a la ventana y filtrarla allí.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi plugin de Claude Code `my-map`, añade una función `classify(tool, input)` que devuelva `{ station, label }` para una llamada a una herramienta, con las estaciones `you`, `files`, `shell`, `web` y `agents`. Read, Edit y Write van a `files` y la etiqueta son las dos últimas partes de la ruta. Bash va a `shell` y la etiqueta es la `description` que se le dio, y si no la primera palabra del comando; un comando que empiece por `curl` o `gh` va a `web`. WebFetch va a `web` y la etiqueta es solo el host, nunca un usuario, ruta o consulta. Cualquier herramienta MCP va a `web` con solo su nombre. Luego, en un hook `tool.call`, envía `{ kind: 'begin', id, station, label }` a mi servidor local sin esperarlo, y `{ kind: 'finish', id, status }` cuando la llamada responda. Antes de escribir nada, consulta la skill `plugin-authoring` para la API exacta de hooks; no inventes llamadas. Escribe pruebas que demuestren que una etiqueta nunca contiene el texto del comando, una contraseña en una URL ni un patrón de búsqueda.

### Qué revisar en la respuesta de Claude

1. La clasificación corre en el hook, en la sesión. El servidor recibe `station` y `label`, nunca `input`.
2. Una etiqueta de una ruta es el nombre del archivo o sus dos últimas partes, no la ruta completa.
3. Una etiqueta de URL es solo el host. Prueba `https://user@example.com/a?q=1` y lee el resultado.
4. Una etiqueta de shell sale de la `description`, no del texto del comando.
5. El envío no se espera: un servidor lento o muerto no puede retrasar una llamada a una herramienta. Comprueba que `begin` y `finish` pasan por una sola cola para que `finish` nunca adelante a `begin`.
6. El hook devuelve la llamada sin cambios. El mapa nunca debe alterar una entrada, un resultado o una decisión.

Si una comprobación falla, di lo que ves: "la etiqueta de una llamada a Bash muestra el comando entero".

### Cómo lo pidió el autor

Esta sí quedó registrada. `docs/project/PROJECT.md` en narsil-mastermind guarda la idea que describe la ventana, con su id `dzdprx`:

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

El paso del plan que se deriva de ella, el paso 4 del mismo archivo:

> "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo."

`odd/tasks/window.md` registra que el dueño empezó este paso con el mensaje `"Paso 4"`. Su spec S4 la escribió el agente, no el autor. Dice que el mapa conserva todo su comportamiento "with the classification run inside the mod: the hub receives the station and the safe label only, never a command, a file's contents, a pattern, a query or a full URL" (con la clasificación ejecutada dentro del mod: el hub recibe solo la estación y la etiqueta segura, nunca un comando, el contenido de un archivo, un patrón, una consulta ni una URL completa). Esa es la decisión que explica esta guía.

#### Reconstrucción a partir del historial de commits

Del `git log -- hooks/map app/renderer/map` en narsil-mastermind, todo el 2026-12-03:

- `33248a6` "feat(mod): classify the work in the session and send the mind map's board operations" (clasificar el trabajo en la sesión y enviar las operaciones del tablero del mapa mental). La clasificación y el envío.
- `008f509` "feat(window): port narsil-check's mind map drawing and board" (portar el dibujo y el tablero del mapa mental de narsil-check). El dibujo en la ventana.
- `ee6a73e` "feat(window): lay out the concept around the live map and chat" (disponer el concepto alrededor del mapa en vivo y el chat). La disposición alrededor.

## Código de referencia

Son extractos cortos citados tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT), cuyo mapa es un port de lot-map (MIT). Tu propia versión puede diferir y seguir siendo correcta.

De `hooks/map/classify.ts`, los casos que deciden una estación y una etiqueta:

```ts
    case 'WebFetch':
      return { station: 'web', label: hostOf(str(input.url)) }
    case 'WebSearch':
      return { station: 'web', label: t.webSearch }
    case 'Agent':
      return { station: 'agents', label: str(input.description) || t.subagent }
```

Del mismo archivo, la etiqueta de shell, y el valor por defecto para cualquier herramienta que no conoce:

```ts
const label = description.trim() || base(lines[0]?.[0] ?? 'shell')
```

```ts
if (mcp === null) return { station: 'shell', label: tool }
```

De `hooks/map/feed.ts`, la cola que mantiene las operaciones en orden:

```ts
const PENDING_MAX = 200
const pending: MapOp[] = []
```

```ts
function post($: EngineInterface, op: MapOp): void {
  if (!target) return
  pending.push(op)
  if (pending.length > PENDING_MAX) pending.shift()
  if (!isDraining) void drain($).catch(() => undefined)
}
```

## Errores comunes y cómo probarlo

Vienen del código y de sus pruebas:

- **Enviar la entrada y filtrar después.** Una vez que un comando llega al hub, puede registrarse o leerlo cualquier cosa que lea el hub. Clasifica donde vive el texto.
- **Una etiqueta de URL que conserva la ruta.** Una ruta puede contener un token. Conserva solo el host, y léelo con la regla de que una contraseña puede contener `/`, `?` o `#`.
- **Etiquetar un comando con su texto.** Usa la descripción que Claude le dio, o el nombre del comando.
- **Fiarse del texto de rechazo de un hook.** Puede repetir el comando. El mapa escribe solo `detuvo <tool>`.
- **Esperar el envío.** Un mapa que espera al hub frena cada herramienta.
- **Dejar que `finish` adelante a `begin`.** Envía desde una sola cola, de una en una.
- **Olvidar empezar de nuevo.** Una sesión recargada o un hub reiniciado envía `reset`, o las entradas viejas se quedan.

Para probarlo, `claude plugin test .` ejecuta `hooks/map/classify.test.ts`. "every kind of call lands on its station" (cada tipo de llamada cae en su estación) comprueba el enrutado, "a command behind a wrapper or inside another is the command it runs" (un comando tras un envoltorio o dentro de otro es el comando que ejecuta) los envoltorios, y "labels never carry what was written, searched or a password" (las etiquetas nunca llevan lo que se escribió, se buscó ni una contraseña) la regla de privacidad. En `hooks/register.test.tsx`, "your message and the answer show on the map and in the chat" (tu mensaje y la respuesta se muestran en el mapa y en el chat) y "a call a settings hook refused shows the hook stopping it, and closes as blocked" (una llamada que rechazó un hook de configuración muestra al hook deteniéndola, y se cierra como bloqueada) comprueban el envío. Luego abre una sesión con el plugin, pídele a Claude que lea un archivo y ejecute `ls`, y mira cómo aparecen las entradas en `Archivos`.

## Para ir más lejos

- El lado de la ventana de esta historia está en [la ventana](/es/mods/mastermind/the-window/). El hub que lleva las operaciones está en [el hub](/es/mods/mastermind/the-hub/).
- El mapa es solo la parte superior del centro de la ventana. El chat bajo él está en [chat y prompts](/es/mods/mastermind/chat-and-prompts/).
- La misma ventana también lista las vulnerabilidades conocidas de la carpeta que estás mirando: [vulnerabilidades](/es/mods/mastermind/vulnerabilities/).
- Nombra tus propios servidores de memoria en `MapSetup` y la estación `Memoria` deja de estar vacía. El tipo de configuración existe en `hooks/map/stations.ts`, pero el mod lo entrega con todas las listas vacías.

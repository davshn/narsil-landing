---
title: Informes de sesión
description: 'Qué le dice cada sesión de Claude Code al hub, cada cuánto, cómo se calcula su estado a partir de los turnos y por qué de la sesión solo salen etiquetas cortas.'
route: mastermind
order: 3
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: app/renderer/app.js
---

## Qué hace

Cada conversación de Claude Code que tiene el mod se informa al [hub](/es/mods/mastermind/the-hub/). El informe es lo que hace que la conversación aparezca en la lista de la ventana, con un estado, un nombre, lo lleno que está su contexto y lo que espera. Sin él la ventana no tendría nada que mostrar.

Un informe dice, en corto: quién es esta sesión, dónde corre, si está trabajando, terminada, esperándote, parada o en error, y, cuando se conocen, los datos extra que lee el panel de Avisos (límites de uso, comprobaciones de pull requests, una rama que va por detrás, los pasos del plan).

El README da el ritmo: el mod "reports the session every 5 seconds and at each turn's start and end" (informa de la sesión cada 5 segundos y al inicio y al final de cada turno). Los estados son `working` durante un turno, luego `done`, `error` o `idle`, y `waiting` mientras espera por ti. El turno de un subagente no cuenta.

El resultado lo ves en la ventana como la palabra de estado en la fila de cada conversación: TRABAJANDO, TE NECESITA, TERMINADA, PARADA y ERROR.

## Cómo funciona por dentro

### El informe en sí

`report` en `hooks/register.tsx` construye un objeto y lo envía con `POST /sessions` al hub. El núcleo es:

```ts
const body = {
  sessionId,
  cwd,
  title,
  status: status(),
  mood,
  ...(xp > 0 ? { xp: progressOf(xp) } : {}),
  ...(await warningsFields($)),
}
```

- `sessionId` es el id de la conversación en la app de escritorio de Claude, leído de la variable de entorno `CLAUDE_CODE_HOST_SESSION_ID`. El código acepta solo `local_` seguido de hasta 64 letras, dígitos o guiones. Fuera de la app no existe ese id, así que la sesión no informa y no aparece en la ventana.
- `cwd` es la carpeta en la que corre, y `title` es el último nombre de esa carpeta. El mod vuelve a leer la carpeta en cada latido, porque la app arranca una conversación en una sesión de reserva y luego la mueve al proyecto.
- `status` es uno de `error`, `waiting`, `working`, `done`, `idle`.
- `mood` y `xp` son de Narsil; la [guía de niveles y ánimo](/es/mods/mastermind/narsil-levels-and-mood/) los cubre.
- `warningsFields` añade lo que se sabe: `role` (`orchestrator`), el modelo y el esfuerzo del último paso, los `limits` de uso, `context`, `cache`, el último estado de `report`, `paused`, `running`, una `suggestion`, un `approval` que la app de Claude espera, `ci`, `branch`, `prs`, los `steps` del plan y las propias `notes` de Claude. Cada uno se omite cuando no se conoce.

El hub no se fía del cuerpo. Cada campo opcional pasa por una comprobación en `hub/registry.mjs` (`SESSION_FIELDS`): un campo con la forma equivocada se descarta y la sesión se conserva. Un `status` malo o un id de sesión malo se rechaza con `400`.

### Cómo se calcula el estado

No viene del motor. Las notas propias del mod en `odd/tasks/mod-bridge.md` explican por qué: "a test cannot raise `session.state` (only the engine does), so the status comes from `turn.start`, `turn.complete` and the mod's own asks" (una prueba no puede elevar `session.state` (solo lo hace el motor), así que el estado sale de `turn.start`, `turn.complete` y las preguntas pendientes propias del mod). La función es corta:

```ts
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Léela en orden:

1. **Waiting gana.** Mientras un permiso o una pregunta de esta sesión está abierto en el hub, la sesión está en `waiting`, sea lo que sea lo demás.
2. **Working** mientras corre un turno. También tras una respuesta que dejó trabajo en segundo plano en marcha, hasta que termina un turno sin ninguno.
3. Si no, a lo que llegó el último turno: `outcome`. En `turn.complete` pasa a `done` para una respuesta, `idle` para un turno abortado y `error` para cualquier otra cosa.

El turno de un subagente termina dentro del de la propia sesión, así que `turn.complete` vuelve pronto para él y no cambia nada. La prueba "a subagent's turn does not change the session's status" (el turno de un subagente no cambia el estado de la sesión) lo fija.

### El latido

`BEAT_MS` vale 5000. `$.clock.every(BEAT_MS, ...)` arranca en `session.start` y, cada vez, el mod:

1. vuelve a leer la carpeta de la sesión y el modelo y el esfuerzo elegidos en la ventana;
2. informa;
3. envía los prompts dictados que esperan en el hub (la [guía del chat](/es/mods/mastermind/chat-and-prompts/) lo cubre);
4. aplica tus aprobaciones de ideas, cuando hay alguna;
5. lee el repositorio (pull requests, rama) en segundo plano, como mucho cada dos minutos (`REPO_EVERY_MS`), porque `gh` y `git ls-remote` consultan a GitHub.

Entre latidos, un informe también sale al instante cuando algo cambia: empieza o termina un turno, cambia el ánimo de Narsil, o Claude llama a `set_warnings`. El comentario sobre `setMood` dice "the same one again sends nothing, so streaming text reports once" (el mismo otra vez no envía nada, así que el texto en streaming informa una vez).

### Cuando el hub no te conoce

Si el envío falla, el mod llama a `ensureHub` y vuelve a enviar. El hub responde `201` la primera vez que oye hablar de una sesión y `204` después. Un `201` cuando la sesión ya era conocida significa que el hub se reinició, o que la ventana quitó la sesión. En ambos casos el mod reconstruye el chat a partir de los propios mensajes de la conversación (`$.session.messages`), los 200 más recientes, así que el chat sobrevive a un reinicio del hub.

Una sesión en silencio durante una hora la descarta el hub, y la ventana también puede quitar una por sí misma. Una sesión quitada reaparece en su siguiente informe.

### La línea STATUS

El acuerdo de trabajo y el formato de informe que el mod pone en el prompt de sistema de una sesión (toda conversación los recibe; el orquestador recibe sus propias reglas) piden a Claude que empiece un informe con una línea `STATUS:`. El mod la lee de la respuesta con una sola expresión regular, en `hooks/boss/register.ts`:

```ts
const REPORT_STATUS = /^\s*STATUS:\s*(plan|working|needs-decision|blocked|done)\b/m
```

Solo mira los primeros 400 caracteres de la respuesta (`reportStatus` los recorta). El valor viaja con el siguiente informe como `report`, hasta tu siguiente mensaje. Así es como el panel de Avisos puede mostrar "una sesión a la espera de una decisión, o bloqueada". El hub acepta solo esas cinco palabras.

### Qué sale de la sesión y qué no

Esta es la regla de privacidad, y el README la enuncia con claridad para el mapa mental: "the hub gets a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only" (el hub recibe una estación y una etiqueta corta (el nombre de un archivo, la descripción que Claude dio a un comando o a un agente, el host de una dirección web), nunca un comando, el contenido de un archivo, un patrón de búsqueda o una consulta; una herramienta MCP muestra solo su nombre).

El mismo cuidado se aplica al plan: "Only the steps' own short texts leave the session, never a subagent's or a session's brief" (solo salen de la sesión los textos cortos de los propios pasos, nunca el encargo de un subagente o de una sesión). Las lecturas del repositorio son `gh pr view`, `gh pr list` y `git ls-remote`, "only read: nothing is fetched or changed" (solo lectura: no se descarga ni se cambia nada).

Una cosa sí sale completa: lo que un permiso te pide aprobar, porque un sí lo aprueba todo. `permissionSummary` en `hooks/label.ts` conserva hasta 2.000 caracteres, y cuando el texto no cabe, no devuelve nada y "the native prompt then decides, never a voice that heard part of it" (entonces decide el aviso nativo, nunca una voz que oyó una parte). La [guía de permisos](/es/mods/mastermind/permissions-and-questions/) entra en ello.

## Constrúyelo con Claude

El ejercicio: una sesión que se informa a un servidor local, con un estado calculado a partir de sus propios turnos.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi mod de Claude Code, añade `hooks/report.ts` que informe de la sesión a un servidor local en `http://127.0.0.1:47291/sessions` con `$.http.fetch`. Mantén cuatro variables de módulo: `isTurnRunning`, `openAsks`, `outcome` (`'done' | 'error' | 'idle'`, empezando en `'idle'`) y el id de sesión leído de `$.env.get('CLAUDE_CODE_HOST_SESSION_ID')`. Escribe `status()`: `waiting` si `openAsks > 0`, `working` si corre un turno, y si no `outcome`. Actualízalas en `turn.start` y `turn.complete`, ignorando los turnos donde `e.agentId` esté definido (subagentes). Informa en `session.start`, al inicio y al final de cada turno, y cada 5 segundos con `$.clock.every`. Nunca dejes que un fetch fallido lance una excepción dentro de la sesión. Consulta `plugin-authoring` para los nombres de los hooks y la forma de los eventos; no los inventes. Escribe pruebas con `claude plugin test .` para: el estado sigue a los turnos, el turno de un subagente no cambia nada, y un hub caído nunca rompe el turno.

### Qué revisar en la respuesta de Claude

1. `status()` es una función pura de tres variables, con el orden waiting, working, outcome.
2. Los turnos de subagente se ignoran en los dos hooks, comprobando `e.agentId`.
3. Cada llamada al servidor está envuelta de modo que un servidor caído se resuelve en "no ok", nunca en un rechazo.
4. El cuerpo del informe lleva un nombre de carpeta y un estado, no texto de comandos ni contenido de archivos.
5. El id de sesión se valida antes de usarlo: un patrón como `^local_[A-Za-z0-9-]{1,64}$`.

Si una comprobación falla, dile a Claude lo que ves: "la sesión sigue en `working` después de que termina un subagente".

### Cómo lo pidió el autor

Esta sí quedó registrada. El paso 3 del plan en `docs/project/PROJECT.md`, el que cubre esta guía, dice:

> "Mod en cada sesión: reporta al hub el estado, las llamadas a herramientas para el mapa, los permisos y las preguntas; recibe del hub las decisiones de tool.check, las respuestas a AskUserQuestion y los prompts dictados."

El registro de tareas `odd/tasks/mod-bridge.md` lo cita como su spec S1 y registra el inicio de la sesión como L1: "Vamos con el paso 3". Su spec S3 fija la regla que explica esta guía: "The mod reports its session (`POST /sessions`) with status `working`, `waiting`, `done`, `error` or `idle`, from `turn.start`, `turn.complete` (subagents' ignored) and its own open asks, plus a heartbeat." (El mod informa de su sesión (`POST /sessions`) con estado `working`, `waiting`, `done`, `error` o `idle`, a partir de `turn.start`, `turn.complete` (los de los subagentes se ignoran) y sus propias preguntas abiertas, más un latido.) Esa frase es la lectura que el agente hizo del paso; las palabras registradas del autor son el paso mismo.

#### Reconstrucción a partir del historial de commits

Del `git log -- hooks/register.tsx` en narsil-mastermind:

- `63ce87c` (2026-12-03) "feat(mod): start the hub and report the session's status" (arrancar el hub e informar del estado de la sesión).
- `e8dc4ac` (2026-12-03) "feat(mod): report every tool call to the work map" (informar de cada llamada a herramienta al mapa de trabajo).
- `0c6df2e` (2026-12-04) "feat(hub): report what Warnings reads from every session" (informar de lo que Avisos lee de cada sesión).
- `c35ec8e` (2026-12-07) "feat: report each session's context fill and prompt cache to the hub" (informar al hub del llenado de contexto y de la caché de prompts de cada sesión).
- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none" (reconstruir el chat de una conversación a partir de sus propios mensajes cuando el hub no tiene ninguno).

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). De `hooks/register.tsx`, el ritmo y el estado:

```ts
const BEAT_MS = 5000
...
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

De `turn.complete` en el mismo archivo, cómo un turno terminado fija el resultado y recoge la línea STATUS:

```ts
    outcome = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'idle' : 'error'
    ...
    lastReport = e.isAborted ? undefined : reportStatus(e.answer)
```

De `hub/registry.mjs`, algunos de los campos que el hub acepta y cómo los limita:

```js
const STATUSES = new Set(['error', 'waiting', 'working', 'done', 'idle'])
// What comes first in the list: an error, then what needs you, then what works.
const PRIORITY = { error: 0, waiting: 1, working: 2, done: 3, idle: 4 }
// A session silent this long is dropped: long enough for one the app put to sleep.
const SESSION_FORGET_MS = 60 * 60_000
```

## Errores comunes y cómo probarlo

- **Tomar el estado de una sola fuente.** Waiting depende de las preguntas pendientes, working de los turnos y del trabajo en segundo plano, y done o error del último turno. Combínalos en una sola función.
- **Dejar que el turno de un subagente termine el turno de la sesión.** Los dos hooks deben mirar `agentId`.
- **Informar solo en el latido.** Un turno que empieza y termina entre dos latidos nunca se vería. Informa también en los bordes del turno.
- **Dejar que un informe fallido rompa el turno.** Cada informe lleva `.catch(() => undefined)`.
- **Enviarlo todo.** Un informe que llevara comandos o contenido de archivos los pondría en un servidor al que otros programas locales pueden intentar llegar. Envía una estación y una etiqueta corta.

Para probarlo, las pruebas del mod cubren cada regla con el kit de pruebas: "a new session reports itself to the hub as idle, with the stored token" (una sesión nueva se informa al hub como idle, con el token guardado), "the status follows the turns: working, then done, error or idle" (el estado sigue a los turnos: working, luego done, error o idle), "a subagent's turn does not change the session's status" (el turno de un subagente no cambia el estado de la sesión), "an answer that leaves background work running keeps the session working until a turn ends without any" (una respuesta que deja trabajo en segundo plano en marcha mantiene la sesión en working hasta que termina un turno sin ninguno) y "the session beats every 5 seconds" (la sesión late cada 5 segundos). Del lado del hub, "a session reports itself and the list puts what needs you first" (una sesión se informa y la lista pone primero lo que te necesita) y "a malformed Warnings field is dropped and the session kept" (un campo de Avisos mal formado se descarta y la sesión se conserva). Ejecútalas con `claude plugin test .` y `node --test --test-timeout=8000 hub/server.test.mjs`.

## Para ir más lejos

- Compara el objeto `report` con `SESSION_FIELDS` en `hub/registry.mjs` campo por campo. Los límites del hub (hasta 12 pasos, hasta 10 notas, hasta 5 límites de uso) son parte del contrato.
- La [ventana](/es/mods/mastermind/the-window/) es el otro extremo de estos informes: lee la lista una vez por segundo (`POLL_MS` en `app/renderer/app.js`) y dibuja una fila para cada una.
- Para ver qué clasifica el mod de una llamada a una herramienta sin enviarlo, lee `hooks/map/classify.ts`; la [guía del mapa mental](/es/mods/mastermind/mind-map/) lo usa.

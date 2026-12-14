---
title: Plan, Avisos e Ideas
description: 'Cómo se llenan los paneles Plan, Avisos e Ideas: pasos de update_plan, set_warnings, propose_idea, comprobaciones de CI, pull requests abiertos y una rama por detrás, leídos de git y gh.'
route: mastermind
order: 14
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/work/steps.ts
  - repo: mastermind
    path: hooks/proposals/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: app/renderer/warnings.js
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
---

## Qué hace

Tres paneles responden a tres preguntas sobre la conversación que estás mirando: qué está haciendo, qué debería revisar, y qué notó que quizá quieras conservar.

- **Plan** muestra la lista de tareas de la conversación: cuántos pasos están hechos, luego cada paso con su estado (hecho, en curso, en espera) y quién lo ejecuta: "Principal" (la conversación principal), "Sesión: …" (una sesión lanzada desde ella) o "Subagente: …" (un subagente). Mientras la conversación no tiene pasos, Plan lista en su lugar los pull requests abiertos de su repositorio. El de la propia rama se marca "esta rama" y los borradores "borrador". Un clic abre uno en tu navegador, o dices "abre el PR 59".
- **Avisos** recoge todo lo que necesita tus ojos, lo más urgente primero.
- **Ideas** muestra lo que Claude propuso fuera de su tarea, con un botón para aprobar o descartar cada una.

Avisos se construye con tres fuentes, en este orden:

1. Las sesiones. El freno de gasto por cada límite del plan al 80 % o más, con cuándo se reinicia. Una sesión que espera un permiso o una pregunta, una decisión (`needs-decision`), o que está bloqueada. Las comprobaciones fallidas de un pull request. Una rama por detrás de su rama por defecto.
2. **"Para revisar"**: los avisos que Claude guarda para esta conversación con la herramienta `set_warnings`.
3. **"Vulnerabilidades"**: las vulnerabilidades conocidas del repositorio (guía [15](/es/mods/mastermind/vulnerabilities/)).

Ideas muestra tres cosas. Primero **"Por aprobar"**, las ideas que propuso la conversación, cada una con ✓ para aprobar y ✗ para descartar. Luego las ideas del registro del proyecto de la carpeta (guía [12](/es/mods/mastermind/projects/)). Por último **"En Anduril"**, las tareas abiertas del proyecto en Anduril, el asistente de correo y calendario de escritorio del autor, que guarda una lista de tareas llamada "Pendientes". Una idea aprobada va ahí.

Un panel cuya parte cambió brilla un momento, y una lista larga se desplaza dentro de su panel.

## Cómo funciona por dentro

Nada de esto se lee desde la ventana. El mod de cada sesión lo reúne y lo envía al hub con su informe (guía [2](/es/mods/mastermind/the-hub/)), y la ventana dibuja lo que guarda el hub.

### Plan: seguir update_plan

La app de escritorio de Claude tiene su propia herramienta de lista de tareas, `mcp__ccd_turn__update_plan`. El mod sigue sus llamadas en `hooks/work/steps.ts`. La entrada toma `items` (una lista nueva), `done` (posiciones terminadas), `start` (una posición que empieza) y `advance` (terminar el paso en curso y empezar el siguiente). `applyPlan` es puro:

```ts
// update_plan takes up to 12 steps; a step's text is a short phrase.
export const STEPS_MAX = 12
export const STEP_TEXT_MAX = 200
```

Quién ejecuta un paso lo decide lo que hace la conversación principal mientras corre el paso. Un paso que un elemento da a una sesión (su `session`), o una llamada a `start_session`, marca una sesión. Una llamada a `Agent` marca un subagente. `handOver` lo escribe en el paso en curso. Un paso que una lista nueva sigue conteniendo por su texto conserva quién lo ejecutó. El propio `update_plan` de un subagente no cambia nada. Solo salen de la sesión los textos cortos de los pasos, nunca un encargo.

### Avisos: lo que un mod puede leer

El mod lee el repositorio de cada sesión como mucho cada dos minutos y solo lo lee. No se descarga ni se cambia nada. De `hooks/boss/repo.ts` y del registro de tareas:

- El pull request de la rama, con `gh pr view`: su número, los nombres de las comprobaciones fallidas (hasta 10) y cuántas están pendientes. Una comprobación pendiente por sí sola no dice nada.
- Los pull requests abiertos del repositorio, con `gh pr list --state open --json number,title,url,isDraft --limit 10`.
- La rama por defecto, con `git ls-remote --symref origin HEAD`, comparada con `git rev-list --count` contra la rama. Cuando los commits nunca se descargaron, el recuento es desconocido y el panel dice "no tiene lo último".

El freno de gasto no necesita leer el repositorio: cada sesión envía los límites del plan, y la ventana conserva la lectura más alta del periodo actual para cada límite.

El hub guarda cada campo solo con su forma y descarta el resto. Por ejemplo, `steps` son hasta 12 de `{ text, status, runner, by? }`, `notes` hasta 10 textos de hasta 300 caracteres, y `prs` hasta 10.

### set_warnings: la lista propia de Claude

`set_warnings` está listada en cada sesión, y una sección de cada prompt de sistema le pide a Claude que la mantenga al día:

```ts
export const NOTES_MAX = 10
export const NOTE_TEXT_MAX = 300
```

Cada llamada reemplaza la lista entera, así que Claude la llama otra vez cuando una se resuelve, y con una lista vacía cuando no queda ninguna. Los ejemplos de aviso del prompt son un riesgo, una comprobación que falló o se saltó, algo no verificado, o una decisión para ti. La lista de tareas y los avisos se guardan en `$.state`, así que sobreviven a una recarga.

### propose_idea: las ideas te esperan

En el acuerdo de trabajo (guía [13](/es/mods/mastermind/orchestrator/)), Claude nunca guarda una idea en Anduril por sí mismo. Llama a `propose_idea` con un `name` (un imperativo corto), una `description` y, solo para la carpeta de otro repositorio, un `project`. El código los limita: `NAME_MAX` es 120, `DESCRIPTION_MAX` 1000 y `PROPOSALS_MAX` 20. Cuando ya esperan 20, la herramienta le dice a Claude que ponga la idea bajo `IDEAS` en su informe.

La idea se guarda en `$.state`, así que sobrevive a una recarga. Tu clic en la ventana no llama al mod. Le llega a través del hub: la ventana envía la decisión, y en su siguiente latido el mod lee la cola (`GET /sessions/<id>/decisions`). Una idea aprobada se guarda con el `save_task` de Anduril bajo el proyecto, que es el nombre de la carpeta del repositorio, también desde uno de sus worktrees. Una descartada se elimina. Cuando Anduril la rechaza, la idea se queda con el motivo, bajo un id nuevo, así que la ventana la vuelve a mostrar. El mod también lee las tareas abiertas del proyecto con el `list_tasks` de Anduril, con el repositorio cada dos minutos y otra vez tras una aprobación. Si no puede, el panel dice que no se pudo leer Anduril.

### Por qué una tarjeta y no un comando

El flujo de `propose_idea` se construyó para que una conversación nunca escriba en tu lista de tareas por su cuenta. Apruebas con un clic o descartas con otro.

## Constrúyelo con Claude

Pídele a Claude un panel y el camino de los datos hasta él. La idea que debe acertar es que la ventana nunca lee el repositorio: lo lee el mod, fuera del latido, en solo lectura y a ritmo lento.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi mod de Claude Code `my-status`, informa de la salud del repositorio con el informe de cada sesión. Como mucho cada dos minutos, y solo leyendo, ejecuta `gh pr list --state open --json number,title,url,isDraft --limit 10` y `git rev-list --count` entre `HEAD` y la punta de la rama por defecto obtenida con `git ls-remote --symref origin HEAD`, usando `$.process.run` en la carpeta de la sesión. Guarda `{ prs, behind }` y añádelos al informe, descartando cualquier campo que no tenga su forma. Añade una herramienta `set_warnings` con hasta 10 líneas cortas, donde cada llamada reemplaza la lista, guárdala en un átomo y añádela también al informe. Añade una sección al prompt de sistema que le pida a Claude mantener la herramienta al día. Nunca ejecutes `git fetch`. Prueba los analizadores con salidas de ejemplo, y prueba que el repositorio se lee una vez cada dos minutos.

### Qué revisar en la respuesta de Claude

1. El repositorio se lee como mucho cada dos minutos, fuera del camino crítico del informe, con el reloj esperado (`await`).
2. Solo se ejecutan comandos de lectura: ningún `fetch`, `pull` ni `checkout`. Un `gh` que falla deja el campo fuera, no es un error.
3. Cada llamada de `set_warnings` reemplaza la lista, la limita a 10 líneas, y la lista se guarda para que una recarga la conserve.
4. El hub o el informe conserva un campo solo con su forma, y descarta el resto.
5. El panel dibuja cada texto como texto, nunca como HTML.

Si una comprobación falla, dile a Claude lo que ves: "el panel sigue en rojo después de arreglar la comprobación fallida y las comprobaciones pasan".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/window-panels.md` en narsil-mastermind guarda las palabras, con sus erratas.

#### Registrado: Plan y Avisos

Las specs citan al autor (2026-12-05). Para Plan, S3:

> "en plan me vas a mostrar el listado de tareas que este haciendo la conversacion en esta charla y su estado, ese listado de (actualizamdo main, generando tests, etc) y si esta siendo ejecutado por la conversacion principal, una conversacion sacada de esta o un subagente"

Para Avisos, S4:

> "los inconvenientes o cosas a revisar que veas en la tarea que estas haciendo"

Las primeras palabras del autor en el mismo registro (L1) piden también todas las vulnerabilidades del repositorio en esa sección, que cubre la [guía 15](/es/mods/mastermind/vulnerabilities/).

El registro de la tarea del orquestador (`odd/tasks/orchestrator.md`, S4) recoge la idea para los avisos de las sesiones:

> "Warnings con contenido real: freno de gasto al 80 %, sesiones bloqueadas esperando una decisión, CI fallido y rama atrasada."

#### Registrado: Ideas que esperan aprobación

`docs/decisions/2026-12.md` (2026-12-10) cita al autor:

> "en ideas deberian aparecer opciones para que yo apruebe o no con un boton, si yo las apruebo se van a anduril si no se eliminan, en ideas tambien deberia apareer lo que esta en anduril como hasta ahora"

#### Reconstrucción a partir del historial de commits

- `ab7e334` (2026-12-05) "feat: report the conversation's task list and Claude's warnings" (informar de la lista de tareas de la conversación y de los avisos de Claude). Su mensaje: el mod sigue `update_plan` y anota quién ejecuta el paso en curso; `set_warnings` está "listed in every session and asked for in every system prompt" (listada en cada sesión y pedida en cada prompt de sistema).
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings" (Ideas y Brief a la izquierda, Plan y Avisos en vivo a la derecha, vulnerabilidades en Avisos).
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice" (listar en Plan los pull requests abiertos de un repositorio y abrirlos con un clic o por voz), leídos "at the same two-minute pace as the checks" (al mismo ritmo de dos minutos que las comprobaciones).
- `6fc32c6` (2026-12-10) "feat: approve proposed ideas in the window before they reach Anduril" (aprobar las ideas propuestas en la ventana antes de que lleguen a Anduril). Las sesiones proponen con `propose_idea` en vez de guardar.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/work/register.ts`, la herramienta que Claude llama para reemplazar sus avisos:

```ts
const WARNINGS_TOOL = {
  name: 'set_warnings',
  description:
    "Narsil Mastermind: Replace the warnings the Narsil Mastermind window shows for this conversation: the problems or things to check you notice in the task at hand (a risk, a failing or skipped check, something not verified, a decision the owner should look at). Each one short line in the owner's language. An empty list clears them.",
  inputSchema: {
    type: 'object',
    properties: { warnings: { type: 'array', items: { type: 'string' }, maxItems: NOTES_MAX } },
    required: ['warnings'],
  },
}
```

De `hooks/proposals/register.ts`, la guarda que mantiene acotadas las ideas en espera:

```ts
if (shown.length >= PROPOSALS_MAX)
  return {
    deny: `${PROPOSALS_MAX} ideas already wait for the owner in the window: put this one under IDEAS in your report.`,
  }
```

También de ahí, cómo una carpeta se convierte en el nombre bajo el que Anduril archiva una idea, worktrees incluidos:

```ts
export function projectName(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean)
  const claude = parts.lastIndexOf('.claude')
  if (claude > 0 && parts[claude + 1] === 'worktrees') return parts[claude - 1] ?? ''
  const parent = parts[parts.length - 2] ?? ''
  if (parent.length > '-worktrees'.length && parent.endsWith('-worktrees'))
    return parent.slice(0, -'-worktrees'.length)
  return parts[parts.length - 1] ?? ''
}
```

## Errores comunes y cómo probarlo

- **Leer el repositorio en cada informe.** Un informe sale cada cinco segundos. Lee como mucho cada dos minutos, y nunca descargues.
- **Esperar mal el reloj.** El registro de tareas recoge que `$.clock.now()` resuelve una promesa, y la primera versión la restaba sin esperarla, así que el límite de dos minutos nunca se cumplía. Una prueba lo atrapó.
- **Esperar el estado en el informe.** El informe del mod lee una copia de módulo de la lista, porque esperar el estado retrasaba los informes y rompía las pruebas de tiempos.
- **Fiarse de cualquier forma.** Un campo mal formado se descarta y la sesión se conserva.
- **Contar las comprobaciones pendientes como un problema.** Las pendientes por sí solas no dicen nada, solo avisan las fallidas.
- **Guardar una idea sin preguntar.** `propose_idea` te espera. Un guardado rechazado conserva la idea, con el motivo.
- **Dibujar texto como HTML.** Cada texto pasa por `textContent`.

Para probarlo, `claude plugin test .` ejecuta las pruebas del mod, incluidas `hooks/work.test.tsx`, `hooks/proposals.test.tsx` y `hooks/boss/repo.test.ts`. El dibujo de la ventana lo comprueba `node --test --test-timeout=8000 app/test/*.test.mjs` (`panels` y `warnings` entre ellas), y las comprobaciones de campos del hub `node --test --test-timeout=8000 hub/server.test.mjs`. A mano: pídele a Claude una tarea de tres pasos con `update_plan`, luego pídele que te avise de una cosa con `set_warnings`, y mira cómo brillan los dos paneles.

## Para ir más lejos

- La guía [15](/es/mods/mastermind/vulnerabilities/) cubre la tercera fuente de Avisos.
- La guía [16](/es/mods/mastermind/narsil-levels-and-mood/) cubre los límites del plan en la parte superior de la ventana.
- Añade una línea a Avisos para un despliegue fallido, y decide si debería saberlo el mod, el hub o la ventana.
- Haz que el panel Plan muestre la hora de inicio de un paso. ¿Qué lado guarda el reloj?

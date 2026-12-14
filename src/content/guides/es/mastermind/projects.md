---
title: Proyectos con el facilitador
description: 'Cómo /idea y project_mode convierten a Claude en facilitador de proyectos: brief, ideas, plan y próximos pasos, de pregunta en pregunta, y cómo cerrar los envía a la lista de Anduril.'
route: mastermind
order: 12
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: hooks/idea/record.ts
  - repo: mastermind
    path: app/project.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/idea-port.md
---

## Qué hace

Un proyecto suele empezar como un montón suelto de ideas. El facilitador convierte el montón en un registro: qué problema resuelves, qué quieres, qué ideas conservas, el plan, y qué hacer a continuación. Claude pregunta y escribe. Tú respondes.

Escribe `/idea my-shelf` en una carpeta y la sesión entra en el modo facilitador. Desde ahí Claude da forma al proyecto contigo, de pregunta en pregunta, en cuatro etapas:

1. **El brief:** el problema, el objetivo, el público y las restricciones.
2. **Ideas:** propuestas y recogidas, luego elegidas o descartadas.
3. **Un plan** de pasos ordenados, construido a partir de las ideas elegidas.
4. **Próximos pasos:** las pocas acciones concretas que vienen justo después de esta conversación.

El registro vive en la carpeta de la sesión, en `docs/project/`:

- `project.json`: el registro en sí, que escriben las herramientas.
- `PROJECT.md`: una copia legible.
- `concept.<ext>`: la imagen del concepto, cuando hay una.

Los comandos, como los lista el README:

| Comando                   | Qué hace                                                              |
| ------------------------- | --------------------------------------------------------------------- |
| `/idea <name>`            | Inicia un proyecto en esta carpeta y activa el modo.                  |
| `/idea`                   | Retoma el proyecto de la carpeta.                                     |
| `/idea imagen`            | Le pide a Claude que haga la imagen del concepto.                     |
| `/idea cerrar`            | Sale del modo. Se niega mientras falten el plan o los próximos pasos. |
| `/idea cerrar forzar`     | Sale del modo aunque falten.                                          |
| `/idea cerrar sin enviar` | Sale del modo sin enviar nada a Anduril.                              |

La herramienta `project_mode` está siempre listada, así que también puedes decirlo con tus propias palabras, escrito o dictado: "abre el modo idea para Estantería".

**Anduril** es el asistente de correo y calendario de escritorio del autor, y guarda una lista de tareas llamada **Pendientes**. Cerrar un proyecto envía sus tareas ahí, como tareas de un proyecto con el mismo nombre: primero los próximos pasos, luego los pasos del plan, luego las ideas abiertas y elegidas. Las ideas descartadas no se envían, y cada elemento va una vez. Sin Anduril, las tareas esperan al siguiente cierre.

En la ventana (guía [4](/es/mods/mastermind/the-window/)), los paneles **Brief** e **Ideas** de la izquierda muestran el registro en vivo. Abrir un proyecto abre la ventana cuando está cerrada y Electron está instalado junto al mod.

## Cómo funciona por dentro

El mod reparte el trabajo en dos archivos. `hooks/idea/record.ts` es puro: la forma del registro, la copia en Markdown, lo que envía el cierre y el prompt del facilitador. `hooks/idea/register.ts` se ocupa del lado del motor: las herramientas, el comando y el estado.

### El modo vive en el estado de la sesión

El modo es un átomo, así que sobrevive a una recarga del mod. El código escribe el plugin y la clave como literales, porque el motor lista el estado de un módulo a partir de ellos:

```ts
const session = atom(
  { plugin: 'narsil-mastermind', key: 'idea' } as const,
  { isActive: false, project: null } as IdeaSession,
  { shape: 'idea-1' },
)
```

El comentario de encima explica la etiqueta `shape`: cámbiala cuando cambien los campos, y el motor rechaza lo que guardó una versión anterior.

### El facilitador es una sección del prompt de sistema

Mientras el modo está activo, `facilitator(project)` añade una sección al prompt de sistema de Claude. Contiene las reglas de la conversación y el registro actual. Las reglas, citadas de `record.ts`:

- "Be proactive: propose concrete ideas, alternatives and tradeoffs without waiting to be asked." (Sé proactivo: propón ideas concretas, alternativas y compensaciones sin esperar a que te lo pidan.)
- "Ask exactly one question at a time, then stop and wait for the answer." (Haz exactamente una pregunta a la vez, luego para y espera la respuesta.)
- "Before saving, say in one or two lines what you will save; save once the person agrees." (Antes de guardar, di en una o dos líneas qué vas a guardar; guarda cuando la persona esté de acuerdo.)
- Las cuatro etapas, y "Do not write product code in this mode unless the person explicitly asks for it." (No escribas código de producto en este modo salvo que la persona lo pida explícitamente.)

El prompt también dice que se escriba el registro en español, ya que su plan, sus próximos pasos y sus ideas se convierten en tareas de Anduril. El commit `90bcea5` (2026-12-10) "feat: write ideas and Anduril tasks in Spanish" (escribir las ideas y las tareas de Anduril en español) hizo explícita esa regla.

### Herramientas que escriben el registro

`project_mode` está siempre listada. Mientras el modo está activo, Claude también tiene `save_brief`, `save_plan`, `add_idea`, `set_idea_status`, `set_next_steps`, `attach_file`, `save_concept_image` y `get_project`. Claude nunca edita `docs/project/` a mano: el prompt dice que el registro se mantiene "only through the Narsil Mastermind project tools" (solo mediante las herramientas de proyecto de Narsil Mastermind).

Las opciones de `project_mode` son `action` (`open` o `close`), `name`, `force` y `sendToAnduril`. `force: true` cierra sin un plan y sin próximos pasos, y `sendToAnduril: false` cierra sin enviar.

### Las escrituras se turnan

Cada cambio lee el registro entero, lo edita y lo vuelve a escribir. Dos llamadas a la vez se pisarían. El código las pone en una cola, y una guarda hace que cualquier escritura fuera de ella falle de forma ruidosa:

```ts
async function saveProject(io: Io, project: Project): Promise<Project> {
  // A new write path outside the queue is easy to add: this makes the tests catch it.
  if (!isQueued) throw new Error('project record writes must run through serialized()')
```

### Qué envía el cierre

`tasksFor(project)` construye la lista, lo más accionable primero: próximos pasos, pasos del plan en orden, luego cada idea que no esté descartada. Cada tarea tiene una clave (una idea por su id, un paso por su texto) guardada en `sentToAnduril`, así que cerrar otra vez envía solo lo nuevo. La descripción de la tarea nombra el proyecto, por ejemplo `Paso 2 de 5 del plan del proyecto "my-shelf" (Narsil Mastermind).`. Cada tarea se guarda con la herramienta `save_task` de Anduril, cuyo campo de proyecto es el nombre del proyecto.

Si Anduril responde con un rechazo, el proyecto lo dice y cerrar otra vez envía el resto. Cerrar también se niega mientras `missingToClose(project)` no esté vacío, por eso Claude redacta un plan y próximos pasos cuando quieres parar antes.

### La ventana lee el registro, nunca una ruta de la página

`app/project.cjs` lee `<folder>/docs/project/project.json` de la sesión que muestra la ventana. La página nunca envía una ruta. El proceso principal toma la carpeta que el hub informa para esa sesión, lee como mucho 1 MB y pasa solo los campos que dibujan los paneles. La imagen del concepto se lee solo cuando de verdad está dentro de `docs/project/`, siguiendo los enlaces, como png, jpg o webp de como mucho 10 MB. Una carpeta de sesión que sea un recurso de red se rechaza, para que Windows nunca envíe tus credenciales al servidor de un recurso.

### El facilitador ocupa el lugar de un panel de navegador

Mastermind muestra el registro en los paneles de la ventana, no en un panel de navegador. La ventana ya no muestra el plan, los próximos pasos, los archivos ni la imagen del concepto, pero `/idea` los sigue guardando en el registro. Un proyecto cerrado sale de la ventana hasta que `/idea` lo abre otra vez (commit `d46ea16`).

## Constrúyelo con Claude

Pídele a Claude un pequeño modo facilitador con un registro en disco. La idea que debe acertar es que cada escritura pase por una sola cola y que una herramienta se niegue a cerrar un proyecto sin su plan.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi mod de Claude Code `my-facilitator`, añade un facilitador de proyectos. `/start <name>` activa un modo y lo guarda en un átomo con una etiqueta `shape`. Mientras está activo, añade al prompt de sistema (`prompt.compose`) una sección que le diga a Claude que haga una pregunta a la vez y que trabaje en cuatro etapas: brief, ideas, plan, próximos pasos. Registra las herramientas `save_brief`, `save_plan`, `add_idea`, `set_next_steps` y `get_project`, que mantienen `docs/project/project.json` con `$.fs`. Pasa cada escritura por una sola cola de promesas y lanza una excepción si una escritura corre fuera de ella. Escribe también un `PROJECT.md` legible tras cada cambio. Añade una herramienta `project_mode` con `action: open | close`; cerrar debe negarse mientras el plan o los próximos pasos estén vacíos, salvo que `force` sea true. Comprueba cada API contra los tipos de plugin-authoring y añade pruebas con `claude-code/testing`.

### Qué revisar en la respuesta de Claude

1. El modo se guarda en un átomo, así que una recarga lo conserva, y el registro es un archivo JSON con un campo `version`.
2. Dos llamadas a herramientas a la vez no pierden una escritura: todas las escrituras pasan por una sola cola.
3. Las herramientas que escriben el registro se listan solo mientras el modo está activo; `project_mode` se lista siempre.
4. Cerrar sin un plan o sin próximos pasos se rechaza, nombrando las partes que faltan, y `force` lo anula.
5. Cerrar envía cada tarea una vez: las claves enviadas se guardan en el registro.

Si una comprobación falla, dile a Claude lo que ves: "llamé a `set_idea_status` y `add_idea` a la vez y desapareció una idea".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/idea-port.md` en narsil-mastermind guarda las palabras del autor como specs.

#### Registrado: el paso y el objetivo

El propio plan del proyecto, en `docs/project/PROJECT.md`, paso 5, traslada las herramientas del facilitador y el registro de `docs/project/` al mod y hace que la ventana reemplace el panel del navegador. El registro de tareas (`idea-port.md`) recoge que el autor empezó el trabajo con el mensaje registrado como L1 (2026-12-03):

> "Ya mergee, continúa con el paso 5"

#### Registrado: la disposición de la ventana

El cambio posterior de disposición está registrado en `odd/tasks/window-panels.md`, spec S1 (2026-12-05): "vamos a eliminar files, y concepto no los veo muy utiles, vamos a pasar el brief a ese lado izquierdo, asi que al lado izquierdo va a quedar ideas y brief".

#### Reconstrucción a partir del historial de commits

Del `git log` de narsil-mastermind:

- `c55ca9e` (2026-12-03) "feat(mod): port narsil-idea's project facilitator" (portar el facilitador de proyectos de narsil-idea). Las herramientas, `project_mode`, `/idea`, el prompt y el cierre hacia Anduril, en `hooks/idea/`.
- `ac53323` y `703a4bb` (2026-12-03) leen el registro de la carpeta de la sesión mostrada, y solo desde dentro de ella. Un verificador independiente encontró que un enlace en `docs/project` hacía que la ventana leyera el registro de otra carpeta; se corrigió.
- `fc3dfe3` (2026-12-03) dibuja los paneles a partir del registro.
- `52bd929` (2026-12-05) pone Brief sobre Ideas a la izquierda.
- `6fc32c6` (2026-12-10) añade `propose_idea`, que cubre la guía [14](/es/mods/mastermind/plan-and-warnings/).
- `d46ea16` (2026-12-10) "fix: hide closed projects in the window until they open again" (ocultar los proyectos cerrados en la ventana hasta que se abran de nuevo).

Un detalle del registro de tareas: el port corrigió un fallo del original. `set_idea_status` comprobaba el estado con `in`, así que una palabra como `toString` pasaba. Ahora comprueba claves propias.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Los comentarios de los archivos se quedan como los escribió el autor.

De `hooks/idea/record.ts`, lo que falta antes de que un proyecto pueda cerrarse:

```ts
export const missingToClose = (project: Project): string[] => [
  ...(project.plan.length === 0 ? ['a plan'] : []),
  ...(project.nextSteps.length === 0 ? ['next steps'] : []),
]
```

También de `record.ts`, el comienzo de lo que el cierre entrega a Anduril (aquí se corta la rama de las ideas):

```ts
export function tasksFor(project: Project): OutgoingTask[] {
  const of = `del proyecto "${project.name}" (Narsil Mastermind).`
  return [
    ...project.nextSteps.map(step => ({ key: `next:${step}`, kind: 'next step' as const, name: step, description: `Siguiente paso ${of}` })),
```

De `hooks/idea/register.ts`, la guarda de la cola mostrada arriba, y la entrada de `project_mode`:

```ts
properties: { action: { type: 'string', enum: ['open', 'close'] }, name: { type: 'string' }, force: { type: 'boolean' }, sendToAnduril: { type: 'boolean' } },
```

La forma del registro es `{ version: 1, name, createdAt, updatedAt, brief, plan, ideas, nextSteps, files, concept }`, de `emptyProject`. Una idea tiene un estado `open`, `chosen` o `discarded`, dibujado en `PROJECT.md` como `○`, `✓` y `✗`.

## Errores comunes y cómo probarlo

Vienen del código y del registro de tareas:

- **Escribir fuera de la cola.** Dos llamadas a la vez se pisan. Mantén una sola cola, y haz que una escritura fuera de ella lance una excepción.
- **Dejar que Claude edite el registro a mano.** Los paneles leen `project.json`. Di en el prompt que solo lo escriben las herramientas.
- **Fiarse de una ruta de la página.** La ventana nunca pide una ruta; pide una sesión. Prueba que una ruta enviada por la página no lee nada.
- **Seguir un enlace fuera de la carpeta.** Una unión en `docs/project` puede apuntar a otro proyecto. Comprueba la ruta real del registro y de la imagen.
- **Comprobar un estado con `in`.** Deja pasar nombres heredados como `toString`. Comprueba claves propias.
- **Cerrar sin un plan.** El facilitador no ha terminado hasta que el plan y los próximos pasos están guardados. Rechaza, y haz que `force` sea explícito.
- **Enviar la misma tarea dos veces.** Guarda en el registro las claves de lo que se envió.

Para probarlo, `claude plugin test .` ejecuta las pruebas del mod, entre ellas `hooks/idea.test.tsx` (17 pruebas cuando se portó el facilitador). El lado de la ventana corre con `node --test --test-timeout=8000 app/test/*.test.mjs`, donde `app/test/project.test.mjs` y `bridge.test.mjs` guardan las sondas del verificador independiente. Pruébalo a mano: `/idea my-shelf` en una carpeta vacía, responde dos preguntas, y luego mira `docs/project/PROJECT.md`.

## Para ir más lejos

- La guía siguiente, [13](/es/mods/mastermind/orchestrator/), trata de dirigir trabajo desde una conversación. Sus ideas también acaban en Anduril, mediante el paso de aprobación de la guía [14](/es/mods/mastermind/plan-and-warnings/).
- Añade una etapa al facilitador, por ejemplo riesgos, y mira qué debería pedir `missingToClose`.
- Haz que la ventana vuelva a mostrar el plan y los próximos pasos.
- Envía las tareas del proyecto a otra lista de tareas. El único lugar que conoce Anduril es `sendToAnduril` en `register.ts`.

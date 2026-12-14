---
title: El orquestador
description: 'Cómo /orquestar hace que una conversación dirija el trabajo entre tus repositorios con un acuerdo de trabajo, un formato de informe, plan_usage y un freno de gasto al 80 % de los límites.'
route: mastermind
order: 13
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/boss/rules.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
  - repo: mastermind
    path: odd/tasks/orchestrator.md
---

## Qué hace

Cuando trabajas en varios repositorios, lo difícil no es el código. Es recordar qué tarea está dónde, qué te está esperando y qué no debe ocurrir sin ti. El orquestador es una conversación que lleva todo eso.

Escribe `/orquestar` en cualquier conversación y se convierte en el orquestador. Diriges el trabajo entre los repositorios de tu carpeta de proyectos, sobre todo por voz a través de la ventana (guía [11](/es/mods/mastermind/approving-by-voice/)). El orquestador hace el trabajo él mismo, en el repositorio del que trata cada tarea y en su propio worktree. Lanza subagentes solo cuando hacen falta: piezas independientes de un plan aprobado que pueden correr a la vez, o lecturas lo bastante amplias como para llenar la conversación. Nunca abre otra conversación.

| Comando            | Qué hace                                  |
| ------------------ | ----------------------------------------- |
| `/orquestar`       | Hace de esta conversación el orquestador. |
| `/orquestar salir` | Sale del modo.                            |

La herramienta `orchestrator_mode` (`action`: `open` o `close`) está siempre listada, así que puedes pedirlo con tus propias palabras. El modo se guarda en el estado de la sesión, así que sobrevive a una recarga. Al abrirlo, la ventana pasa a esta conversación.

Con el modo vienen tres cosas:

- **Las reglas.** El prompt de sistema las lleva palabra por palabra, con el encargo del subagente y el formato de informe.
- **El acuerdo de trabajo.** Toda tarea lo sigue: primero el plan, una rama y un worktree, comprobaciones antes de cada push, y nada se sube, se abre como pull request ni se fusiona sin ti.
- **`plan_usage`.** Una herramienta que dice cuánto se ha usado de cada límite del plan, cuándo se reinicia y si se aplica el freno de gasto.

Las reglas están escritas para la configuración del propio autor. Nombran `E:\Proyectos` como la carpeta que contiene los repositorios y escriben en el texto las decisiones permanentes del dueño. Usa la guía para aprender la forma, y luego cambia esas líneas para tu máquina.

## Cómo funciona por dentro

Todas las reglas viven en un solo archivo, `hooks/boss/rules.ts`. `hooks/boss/register.ts` activa y desactiva el modo y entrega el texto. `hooks/boss/repo.ts` lee el repositorio de cada sesión para Avisos (guía [14](/es/mods/mastermind/plan-and-warnings/)).

### Un acuerdo, tres canales

Las mismas nueve reglas llegan a toda conversación, con pequeñas diferencias en quién aprueba y adónde van las ideas. El tipo del código es `Channel = 'orchestrator' | 'direct' | 'lead'`:

- **`lead`:** el propio orquestador, trabajando para ti directamente en cualquier repositorio.
- **`orchestrator`:** una sesión de proyecto que el orquestador lanzó, cuyo primer prompt empieza por `# Brief:`. Recibe el acuerdo y el formato de informe en su prompt de sistema.
- **`direct`:** cualquier conversación que abras tú mismo. Recibe el mismo acuerdo: apruebas su plan en la conversación, y trabaja en su propio worktree solo cuando tiene uno.

Así las reglas se quedan en un solo sitio. Las nueve reglas, en resumen:

1. **Primero el plan.** Informa la opinión y el plan con `STATUS: plan` y no cambies nada hasta que lo apruebes.
2. **Git.** Nunca hagas commit en `main`. Trabaja en una rama desde un `main` actualizado, en su propio worktree, con Conventional Commits y las comprobaciones del proyecto antes de cada push. Una tarea, una rama, un pull request normal.
3. **Revisión de gentle-ai.** Aprobaste por adelantado la revisión independiente para cada candidato, así que la sesión ejecuta su invocación `granted` de inmediato. Subir, el pull request y fusionar siguen la regla 4.
4. **Espera por ti antes de** subir o abrir el pull request, borrar lo que no se puede reconstruir, o cambiar algo fuera de la tarea.
5. **Nunca** añadas etiquetas a los pull requests, fusiones ni toques un repositorio del que no trata la tarea.
6. **Los artefactos** (código, comentarios, commits, pull requests, docs) van en inglés. Las ideas y las tareas de Anduril van en español.
7. **Las ideas y correcciones** que notes fuera de la tarea te llegan con `propose_idea`, y en el informe bajo `IDEAS`. No actúes sobre ellas.
8. **Al terminar,** vuelve a `main`.
9. **Pausar y reanudar** a petición: termina el paso, informa `STATUS: blocked`, y continúa desde `NEXT` más tarde.

### El formato de informe

Cada turno acaba con este informe, y sus dos primeras líneas deben tener sentido por sí solas, porque la ventana las lee primero en voz alta:

```
STATUS: plan | working | needs-decision | blocked | done
DECISION: <one question for the owner with its options, or "none">
SUMMARY: <two or three lines: what is true now>
DETAILS: <plan, changes, checks run with their results, branch and pull request>
IDEAS: <ideas or corrections outside this task, or "none">
NEXT: <what you do once the owner answers, or "nothing">
```

La ventana convierte un informe en voz con la decisión primero (guía [10](/es/mods/mastermind/reading-aloud/)), y Avisos muestra las sesiones cuyo último informe dice `needs-decision` o `blocked`.

### Los subagentes reciben las reglas en su encargo

Un subagente no recibe el prompt de sistema del mod. Así que el orquestador pega las reglas del subagente en cada encargo, completas: haz solo tu pieza, nunca subas ni fusiones, ejecuta las comprobaciones e informa de cada una con su resultado, nunca borres lo que no se puede reconstruir, y cuando la pieza parezca mal, para con `STATUS: needs-decision`. El encargo también cita la petición del dueño palabra por palabra y las reglas del propio `CLAUDE.md` del proyecto. El orquestador lanza como mucho cuatro a la vez, nunca dos en el mismo worktree, y revisa cada diff y ejecuta él mismo las comprobaciones antes de creer un informe.

### El freno de gasto

`BRAKE_PERCENT` vale 80. Con `plan_usage` el orquestador lee los límites de 5 horas y semanal del plan en cada informe y antes de lanzar un subagente. Cuando cualquier límite llega al 80 %, no lanza ningún subagente nuevo, termina el paso en curso e informa `STATUS: blocked`, diciéndote cuándo se reinicia el límite. `usageText` construye la respuesta:

```ts
const verdict =
  braking.length > 0
    ? `The spending brake applies (${braking.map((limit) => LIMIT_NAMES[limit.kind] ?? limit.kind).join(' and ')} at or past ${BRAKE_PERCENT} %): start no new subagent, finish the step in progress and pause.`
    : `Every limit is under ${BRAKE_PERCENT} %.`
```

El motor da los límites mediante `$.session.usage()` (`five_hour` y `seven_day`, con `percentUsed` y `resetsAt`). En un plan sin límites, `plan_usage` dice que aún no se conoce ninguno. El motor responde al registro de una herramienta solo con la herramienta, así que `plan_usage` sigue listada tras cerrar el modo y se niega ahí.

### Cómo llega el modo al prompt

El motor toma un solo hook `prompt.compose` sin emparejar por mod, así que la sección del facilitador y la del orquestador pasan por un solo hook, cada una protegida por su propio modo. Una prueba fija ambas secciones juntas. Un prompt de usuario que empieza por `# Brief:` hace de una sesión una sesión de proyecto.

### Las decisiones viven en archivos

`docs/decisions/` guarda una línea fechada por cada decisión del dueño sobre cómo funciona el orquestador, un archivo por mes. Las reglas le dicen al orquestador que añada una línea solo para decisiones sobre el propio orquestador, y que la proponga para el acuerdo cuando corriges algo que debería valer para toda tarea.

## Constrúyelo con Claude

Pídele a Claude un modo que cambie el prompt de sistema y ofrezca una herramienta. La idea que debe acertar es que las reglas vengan de una sola fuente, entregadas por un solo hook.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi mod de Claude Code `my-boss`, añade un modo orquestador. `/orchestrate` lo activa y `/orchestrate leave` lo desactiva; guarda el modo en un átomo. Pon las reglas en un solo archivo, `rules.ts`, como una cadena con un acuerdo de trabajo (primero el plan, una rama por tarea, nada se sube ni se fusiona sin mí) y un formato de informe que acabe cada turno con `STATUS`, `DECISION`, `SUMMARY`, `DETAILS`, `IDEAS`, `NEXT`. Añade ese texto al prompt de sistema con `prompt.compose` solo mientras el modo esté activo. Registra una herramienta `plan_usage` que lea `$.session.usage()` y diga, para los límites de 5 horas y semanal, cuánto se ha usado y si alguno está al 80 % o más; rechaza la herramienta fuera del modo. Comprueba cada API contra los tipos de plugin-authoring y prueba que la sección aparece solo mientras el modo está activo.

### Qué revisar en la respuesta de Claude

1. Las reglas son una constante en un archivo, y la sección la añade `prompt.compose` solo mientras el modo está activo.
2. El modo sobrevive a una recarga porque se guarda en un átomo.
3. `plan_usage` devuelve el porcentaje usado de cada límite y dice si se aplica el freno del 80 %, con la palabra "reset" cuando sabe cuándo.
4. Una sesión que no activó el modo no recibe texto del orquestador.
5. El formato de informe se cita en las reglas, no se resume.

Si una comprobación falla, dile a Claude lo que ves: "las reglas del orquestador aparecen también en una conversación donde nunca escribí el comando".

### Cómo lo pidió el autor

Esta sí quedó registrada. `docs/decisions/` y `odd/tasks/orchestrator.md` en narsil-mastermind guardan las palabras.

#### Registrado: el objetivo y las decisiones

El objetivo del proyecto en `docs/project/PROJECT.md` lo nombra: orquestar con sesiones por proyecto, un acuerdo de trabajo, informes, un freno de gasto, pausar y reanudar, decisiones y Anduril.

El registro de tareas (`orchestrator.md`, L1, 2026-12-04) recoge la orden que inició el paso: "Ya mergee, continúa con el paso 6". Su S5 recoge la elección del autor sobre cómo activar el modo, "Modo con comando (Recomendado)": un comando `/orquestar` y una herramienta `orchestrator_mode` "para pedirlo con palabras o por voz".

La decisión del 2026-12-10 cambió cómo funciona el orquestador. El autor escribió:

> "la otra opcion es hacer las tareas que requieran orquestacion en la conversacion principal y solo sugagentes cuando sea necesario (nunca abrir conversaciones nuevas ya que es un complique y no puedo manejarlo por voz)"

La misma entrada recoge "asegurate que las reglas de mastermind se cumplan, no son opcionales".

El freno de gasto fue una idea adoptada el 2026-11-27, registrada en `docs/decisions/2026-11.md`: "a spending brake at 80 % of the plan limits with written checkpoints" (un freno de gasto al 80 % de los límites del plan con puntos de control escritos).

#### Reconstrucción a partir del historial de commits

- `e91db3e` (2026-12-04) "feat(mod): orchestrate with narsil-boss's rules from any session" (orquestar con las reglas de narsil-boss desde cualquier sesión). El modo, las reglas y `plan_usage`.
- `0c6df2e` y `4d34c7a` (2026-12-04) informan de lo que lee Avisos desde cada sesión y lo dibujan.
- `f234a29` (2026-12-05) "feat(boss): give every conversation the working agreement and the report format" (dar a cada conversación el acuerdo de trabajo y el formato de informe).
- `6ca0837` (2026-12-10) "feat(orchestrator): work in its own conversation with subagents, never new sessions" (trabajar en su propia conversación con subagentes, nunca en sesiones nuevas). Su mensaje da la razón: bajo Remote Control la app de Claude se niega a iniciar una sesión en otra carpeta, y el dueño no puede seguir otras conversaciones por voz.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/boss/rules.ts`, las constantes que marcan una sesión de proyecto y el freno:

```ts
export const BRIEF_MARK = '# Brief:'

/** The 80 % of the spending brake, on any plan limit. */
export const BRAKE_PERCENT = 80
```

Los tres canales:

```ts
type Channel = 'orchestrator' | 'direct' | 'lead'
```

La primera regla del acuerdo, como la construye la plantilla, con `approves` cambiando según el canal:

```ts
1. **Plan first.** Before changing anything, report your opinion and plan, with \`STATUS: plan\`. Cover the approach, the files, the risks, and anything in the request that looks wrong or conflicts with the code. ${approves} If the plan changes materially later, stop and report again.
```

## Errores comunes y cómo probarlo

- **Abrir otras conversaciones.** Bajo Remote Control la app lo rechaza, y no puedes seguirlo por voz. Haz el trabajo en la propia conversación del orquestador.
- **Dos escritores en un worktree.** Las reglas lo prohíben. Da a cada subagente el suyo.
- **Creer un informe.** El orquestador lee el diff y ejecuta él mismo las comprobaciones antes de decirte que una tarea está hecha.
- **Lanzar un subagente pasado el freno.** Lee `plan_usage` antes de lanzar uno, no después.
- **Subagentes sin las reglas.** Un subagente nunca ve el prompt de sistema. Cita las reglas en su encargo.
- **Reglas que difieren en dos sitios.** Una sesión de proyecto, una sesión directa y el orquestador comparten un texto construido por `agreementRules`. Una copia en un `CLAUDE.md` se desvía.
- **Dejar tus propias rutas.** `E:\Proyectos` es del autor. Cámbiala antes de compartir las reglas.

Para probarlo, `claude plugin test .` ejecuta `hooks/boss.test.tsx` (el modo, las secciones, `plan_usage`, el encargo) y `hooks/boss/repo.test.ts` (los analizadores que leen `gh` y `git`). Durante el paso del orquestador, el registro contó 79 pruebas del mod pasando. Pruébalo a mano: escribe `/orquestar`, pide una tarea pequeña y comprueba que la primera respuesta es un informe que empieza por `STATUS: plan` y que nada cambia antes de que apruebes.

## Para ir más lejos

- Lee la guía siguiente, [14](/es/mods/mastermind/plan-and-warnings/), para ver qué muestran los paneles sobre las sesiones que dirige el orquestador, y dónde esperan tu aprobación sus ideas.
- Pon el freno de gasto en otro porcentaje y mira qué pruebas y textos necesitan cambiar.
- Añade una regla tuya al acuerdo y anota por qué en `docs/decisions/`, con la fecha y tus palabras, como hace el autor.
- Compara con la guía [12](/es/mods/mastermind/projects/): el facilitador da forma a lo que se construye, el orquestador dirige cómo se construye.

---
title: Niveles, ánimos y conversaciones de Narsil
description: 'Cómo Narsil crece con XP en cinco etapas, representa cada herramienta con un ánimo, y cómo Conversaciones muestra el estado, el contexto, la caché de prompts de cada sesión y los límites del plan.'
route: mastermind
order: 16
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/xp.ts
  - repo: mastermind
    path: hooks/mood.ts
  - repo: mastermind
    path: hooks/usage.ts
  - repo: mastermind
    path: app/renderer/level.js
  - repo: mastermind
    path: app/renderer/limits.js
  - repo: mastermind
    path: app/renderer/conversations.js
  - repo: mastermind
    path: app/renderer/narsil/sprite.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/narsil-moods.md
---

## Qué hace

Narsil es la serpiente marina en el núcleo del mapa mental de la ventana (guía [5](/es/mods/mastermind/mind-map/)). No es decoración. Muestra, de un vistazo, qué está haciendo la conversación que estás mirando, y cuánto trabajo ha visto terminar. Sus niveles, sus ánimos y su sprite son parte de Mastermind, que los cuenta en el mod de cada sesión.

**Crece.** Cada sesión gana experiencia (XP) por las mismas tres cosas:

| Qué                                   | XP  |
| ------------------------------------- | --- |
| Un turno que termina en una respuesta | 10  |
| Una ejecución de pruebas que pasa     | 5   |
| Un subagente que termina              | 3   |

Un turno que deja trabajo en segundo plano en marcha no gana ninguno. El nivel N necesita N × 100 XP: el nivel 1 necesita 100 para llegar al nivel 2, el nivel 2 necesita 200 más, y así. Sus cinco etapas empiezan en los niveles 1, 5, 10, 20 y 35, que son un total de 0, 1.000, 4.500, 19.000 y 59.500 XP. La XP se guarda en el almacén del mod, compartido por todas las sesiones, así que una conversación nueva no empieza de cero. En la parte superior de la ventana lees, por ejemplo, "⭐ Nivel 5 · 100/500 XP": el más alto que informa cualquier sesión. Cuando sube de nivel, celebra durante 6 segundos ("NIVEL 3"), y durante 9 cuando llega a una etapa nueva ("¡ETAPA 2!").

**Representa el ánimo.** Cada herramienta tiene su propio ánimo, y el sprite lo interpreta: leyendo cuando Claude lee, buscando para Grep, Glob y la web, escribiendo para Edit y Write, ejecutando para Bash, pensando mientras el modelo piensa, y así. Cuando una herramienta falla se asusta, y cuando un turno termina con una respuesta celebra.

**La lista de conversaciones.** El panel **Conversaciones** de la columna derecha lista cada conversación que el hub conoce (guía [2](/es/mods/mastermind/the-hub/)). Cada fila dice:

- su estado en palabras: `TRABAJANDO`, `TE NECESITA`, `TERMINADA`, `PARADA` o `ERROR`;
- su nombre, que es el de su repositorio, y "orquestadora" para el orquestador (guía [13](/es/mods/mastermind/orchestrator/));
- lo llena que está su ventana de contexto, como una barra y un porcentaje, ámbar desde el 60 % y roja desde el 85 %, con sus tokens al pasar el ratón ("82k / 200k");
- cuánto dura su caché de prompts: "🧊 42 min", luego "🧊 fría".

**Los límites del plan** están arriba, junto al estado del hub: "5 h: 19 % · se reinicia 02:10" y "Semanal: 56 % · se reinicia lun, 23:00", cada uno como una pastilla llena según lo usado, ámbar al 80 %.

## Cómo funciona por dentro

Los módulos de `hooks/` son funciones puras sobre valores simples. `hooks/register.tsx` se ocupa del almacén, los eventos y el reloj, y envía los resultados al hub con cada informe. La ventana vuelve a comprobar cada número antes de que llegue a su dibujo.

### XP y niveles

Toda la regla cabe en `hooks/xp.ts`. Guarda una clave en el almacén, `xp`, un número entero. `levelOf` sube por los niveles:

```ts
export function levelOf(xp: number): Level {
  let level = 1
  let left = Math.max(0, Math.floor(xp))
  while (left >= level * PER_LEVEL) {
    left -= level * PER_LEVEL
    level += 1
  }
  return { level, into: left, needed: level * PER_LEVEL }
}
```

`progressOf(xp)` devuelve el total, el nivel, cuánto llevas en él, cuánto necesita y la etapa. Sin XP todavía, no va nada en el informe. Un valor guardado de cualquier versión lo lee `xpOf`, que devuelve un número entero o cero.

### Qué comandos cuentan como pruebas

Una ejecución de pruebas que pasa es un comando de `Bash` o `PowerShell` cuyo texto coincide con una lista, y que no falló. La lista incluye el propio ejecutor de Node: `npm test`, `pnpm test`, `yarn test`, `go test`, `cargo test`, `node --test`, `claude plugin test`, `pytest`, `vitest`, `jest` y otros. La comprobación `isTestCommand` es una expresión regular con un límite de palabra alrededor del nombre de cada ejecutor, aplicada al texto del comando. La ejecución cuenta solo cuando la herramienta no devolvió un error.

### Ánimos: una tabla y una función para el final

`hooks/mood.ts` tiene doce ánimos: `greeting`, `idle`, `thinking`, `talking`, `reading`, `searching`, `writing`, `running`, `asking`, `scared`, `celebrating` y `failed`. Una tabla asigna cada herramienta a un ánimo, y todo lo desconocido es `running`:

```ts
export function toolMood(tool: string): Mood {
  return ASKING_TOOLS.has(tool) ? 'asking' : (MOOD_BY_TOOL[tool] ?? 'running')
}
```

El mod sigue los eventos de la sesión e informa el ánimo en cuanto cambia: `greeting` cuando empieza la sesión, `thinking` cuando empieza un turno y mientras el modelo piensa, `talking` mientras la respuesta de la conversación principal llega en streaming, el propio ánimo de la herramienta en cada llamada, `asking` para una pregunta, un plan o un permiso, y `scared` cuando una herramienta falla. Las herramientas de la lista de tareas no cambian nada, y tampoco las llamadas de otros mods. Solo cuentan las llamadas de la conversación principal, no las de un subagente.

El final del turno es una función aparte:

```ts
export function endMood(
  reason: string,
  { isAsked, background }: { isAsked: boolean; background: number },
): Mood {
  if (reason === 'answer') return isAsked ? 'asking' : background > 0 ? 'running' : 'celebrating'
  return reason === 'aborted' ? 'idle' : 'failed'
}
```

Una respuesta celebra, salvo que te deje una pregunta (`asking`) o que siga corriendo trabajo en segundo plano (`running`). Un turno detenido es `idle` y cualquier otro final es `failed`. En `register.tsx` la XP del turno se paga solo cuando el ánimo con el que termina no es `running`, por eso un turno con trabajo aún en marcha no gana ninguna.

### Contexto y caché

`hooks/usage.ts` construye los dos campos de una fila. `contextField` conserva el porcentaje, los tokens y el tamaño de la ventana cuando la última respuesta los dijo, redondeados y limitados entre 0 y 100. `cacheField` guarda cuándo se enfría la caché, como `endsAt`, a partir de la hora de la última petición de un turno terminado. Cuánto dura depende de tu cuenta:

```ts
export const CACHE_MINUTES_PLAN = 60
export const CACHE_MINUTES_KEY = 5
```

Un plan con límites de uso es una suscripción, así que la caché dura una hora. La de una clave de API dura cinco minutos. Una conversación que está trabajando no muestra caché, ya que su turno la vuelve a escribir. Una conversación iniciada antes de que el mod informara su contexto muestra "Contexto: —".

### El sprite y la lista en la ventana

El sprite es `app/renderer/narsil/sprite.js`. Se dibuja en una shadow root, aparte de los estilos de la página, y solo otra vez cuando cambia su ánimo, su etapa o una celebración, así que sus animaciones siguen corriendo. Tiene una pose animada para cada estado (`hola`, `parada`, `trabajando`, `necesita`, `terminado`, `error`) en el tema claro y en el oscuro, cinco etapas de ellas. Los clics la atraviesan hasta el mapa.

`app/renderer/conversations.js` pone cada conversación en el lugar que recibió cuando entró por primera vez, así que un cambio de estado o de la sesión mostrada no mueve ninguna; una nueva va la última, y la ventana conserva el orden cuando se abre otra vez. La mostrada va enmarcada y marcada con "aquí". Un clic muestra esa conversación. Su flecha la abre en la app de Claude. Su ✕ pregunta primero, luego la quita de la lista y la archiva en la app.

`app/renderer/limits.js` toma los límites de cada sesión y conserva, para cada tipo, la lectura más alta del periodo actual. Las sesiones leen los límites con un poco de diferencia, y una lectura de un periodo que ya se reinició no vale. `app/renderer/level.js` comprueba que la forma de la XP sean números enteros dentro de los límites, y conserva el total más alto de cualquier sesión.

## Constrúyelo con Claude

Pídele a Claude un pequeño sistema de experiencia con un módulo puro. La idea que debe acertar es que las reglas son funciones puras y el código del motor solo las alimenta.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi mod de Claude Code `my-pet`, añade experiencia. Pon las reglas en un módulo puro `xp.ts` sin importaciones del motor: 10 XP por un turno que termina con `answer`, 5 por un comando de Bash que coincide con una lista de ejecutores de pruebas y no falla, y 3 por un subagente que termina. El nivel N necesita N × 100 XP para llegar al nivel N+1; escribe `levelOf(xp)` que devuelva `{ level, into, needed }` y `stageOf(level)` con cinco etapas que empiezan en los niveles 1, 5, 10, 20 y 35. Guarda el total en el almacén del mod bajo una sola clave, `xp`, léelo con una función que devuelva 0 para cualquier cosa que no sea un número finito positivo, y añádelo al informe de la sesión. Un turno que termina con trabajo en segundo plano aún en marcha no gana nada. Prueba `levelOf` en los límites (99, 100, 299, 300 XP) y `stageOf` en 4, 5, 34 y 35.

### Qué revisar en la respuesta de Claude

1. `xp.ts` no importa nada del motor, así que una prueba unitaria no necesita simulaciones.
2. El total se guarda en una sola clave y se lee mediante una función que rechaza los valores que no son números finitos positivos.
3. `levelOf(100)` es el nivel 2 con 0 dentro y `levelOf(299)` es el nivel 2 con 199 dentro.
4. La etapa cambia exactamente en los niveles 5, 10, 20 y 35.
5. Solo cuenta como ejecución de pruebas que pasa un resultado de Bash que no falló.

Si una comprobación falla, dile a Claude lo que ves: "llegué a 100 XP y la barra sigue diciendo nivel 1".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/narsil-moods.md` en narsil-mastermind guarda las palabras.

#### Registrado: traerla entera

La spec S1 cita al autor (2026-12-07):

> "deberias traer todo, y actuar de acuerdo a lo que hace la conversacion, con las reglas de narsil pet"

Cuando se mostró el plan, el autor pidió que el trabajo fuera en otro pull request: "en otro pr, el 40 ya lo mergee" (el 40 es el de los niveles). El plan aprobado está en S2 del mismo archivo: las reglas del ánimo en el mod de cada sesión, enviadas al hub solo cuando el ánimo cambia, y el sprite dibujado en una shadow root.

El mismo registro (S3) dice que un turno que termina con trabajo en segundo plano aún en marcha no gana XP.

#### Reconstrucción a partir del historial de commits

- `6fb16ab` (2026-12-07) "feat: bring Narsil's levels from narsil-pet to Mastermind" (traer los niveles de Narsil de narsil-pet a Mastermind). Su mensaje: cada sesión gana XP (10 por turno respondido, 5 por ejecución de pruebas que pasa, 3 por subagente terminado), la guarda en el almacén del mod y la informa. La ventana muestra el nivel y celebra un nivel o una etapa nuevos.
- `3c26ce4` (2026-12-07) "feat: report Narsil's mood under narsil-pet's rules" (informar el ánimo de Narsil con las reglas de narsil-pet). Cada sesión sigue lo que hace Claude e informa el ánimo según cambia.
- `c35ec8e` y `f03325a` (2026-12-07) informan al hub del llenado de contexto y de la caché de prompts de cada sesión y listan cada conversación con su estado, contexto y caché.
- `0cac797` (2026-12-04) "feat(app): show the plan's 5-hour and weekly limits at the top" (mostrar arriba los límites de 5 horas y semanal del plan). Su mensaje dice que para cada límite vale la lectura más alta del periodo actual.
- `acc1c02` (2026-12-13) "fix(app): check the shape of Narsil's experience before it reaches her drawing" (comprobar la forma de la experiencia de Narsil antes de que llegue a su dibujo). Por eso `level.js` vuelve a comprobar los números.

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

De `hooks/xp.ts`, las tres ganancias y las etapas:

```ts
export const XP_GAIN = {
  turn: 10,
  tests: 5,
  agent: 3,
} as const

// Narsil grows up in stages: the first level of each, from the hatchling (stage 1) to the grown serpent (stage 5).
export const STAGE_FROM = [1, 5, 10, 20, 35] as const

export function stageOf(level: number): number {
  return STAGE_FROM.filter((from) => level >= from).length || 1
}
```

De `hooks/mood.ts`, las herramientas cuyas llamadas no son trabajo para ella:

```ts
// The main conversation's task list: keeping it is no work she acts out.
const QUIET_TOOLS = new Set([
  'TodoWrite',
  'TaskCreate',
  'TaskUpdate',
  'mcp__ccd_turn__update_plan',
  'mcp__ccd_turn__wrap_up',
])
```

De `hooks/usage.ts`, cuándo se enfría la caché:

```ts
export function cacheField(requestAt: number, minutes: number): CacheField {
  return { endsAt: requestAt + minutes * 60_000, minutes }
}
```

De `app/renderer/level.js`, el texto en la parte superior de la ventana:

```js
export const levelText = (xp) => `⭐ Nivel ${xp.level} · ${xp.into}/${xp.needed} XP`
```

## Errores comunes y cómo probarlo

- **Poner las reglas en el hook.** La XP, los niveles y los ánimos son puros en `xp.ts` y `mood.ts`. El hook solo los alimenta.
- **Pagar por un turno con trabajo en marcha.** Un turno que se detiene con tareas en segundo plano aún corriendo no ha terminado. Muestra `running` y no gana nada.
- **Dejar que los subagentes la muevan.** Solo las llamadas de la conversación principal fijan su ánimo. Las llamadas de un subagente la harían saltar de un lado a otro.
- **Contar como trabajo las llamadas a la lista de tareas de la app.** Están en la lista silenciosa.
- **Fiarse de un número guardado.** El valor de cualquier versión pasa por `xpOf`. La ventana vuelve a comprobar la forma antes de dibujar.
- **Mezclar la duración de la caché.** La caché de una suscripción dura una hora y la de una clave de API cinco minutos. Una conversación que trabaja no muestra ninguna.
- **Mover filas en cada cambio.** Una fila conserva el lugar que recibió cuando entró por primera vez.

Para probarlo, `claude plugin test .` ejecuta `hooks/xp.test.ts`, `hooks/mood.test.ts` y `hooks/usage.test.ts`. El lado de la ventana corre con `node --test --test-timeout=8000 app/test/*.test.mjs`. Pruébalo a mano: pídele a Claude que lea un archivo y mírala actuar como `reading`, luego ejecuta tus pruebas y mira cómo la XP crece 5 cuando pasan.

## Para ir más lejos

- El arte del sprite viene de `tools/port-narsil-sprite.mjs` y `tools/narsil-loop.mjs`, que convierten vídeos de 8 segundos en pequeños bucles. Las etapas 1 y 2 tienen bucles más nítidos del propio autor.
- Añade una sexta ganancia, por ejemplo un pull request fusionado, y decide de dónde viene su evento.
- Compara la barra de contexto con el anillo de contexto del mapa mental (guía [5](/es/mods/mastermind/mind-map/)): ¿cuál de las dos debería avisarte primero?
- La guía [17](/es/mods/mastermind/keys-and-privacy/) cierra la ruta con las claves y lo que sale de tu ordenador.

---
title: Permisos y preguntas
description: 'Cómo el mod espera la respuesta de la ventana a los permisos y preguntas de Claude sin límite de tiempo mientras la ventana está abierta, vuelve al aviso habitual y mantiene el hub fuera de alcance.'
route: mastermind
order: 7
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: hooks/attachments.ts
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: hooks/attachments.test.ts
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/renderer/cards.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## Qué hace

Claude Code te pregunta cosas. Un permiso: "¿puedo ejecutar este comando?" Una pregunta: "¿qué opción quieres?" Normalmente cada una te espera en la terminal o en la app de Claude, y tienes que estar ahí.

Con Narsil Mastermind, mientras su ventana está abierta, cada permiso y cada pregunta de cada sesión aparece también como una **tarjeta** sobre el mapa mental. Una tarjeta de permiso muestra la sesión, la herramienta y todo lo que estás aprobando, con `Permitir` y `Denegar`. Una tarjeta de pregunta muestra cada pregunta con sus opciones y un campo para otra respuesta, y `Responder` queda disponible cuando cada pregunta tiene una respuesta. Las dos tarjetas dicen `sin límite`: la sesión espera mientras la ventana esté abierta.

Tres cosas que conviene saber:

- Puedes responder desde la tarjeta, sin límite de tiempo. La voz también puede responder, lo que es [aprobar con la voz](/es/mods/mastermind/approving-by-voice/). Esta guía trata del lado que espera.
- Si la ventana se cierra, la sesión deja de esperar y aparece el aviso habitual de Claude. Con la ventana cerrada desde el principio, el aviso habitual aparece de inmediato.
- Algunas llamadas nunca se ofrecen a la ventana: las que tocan el propio hub.

## Cómo funciona por dentro

El mod hace la espera. La ventana solo responde a través del hub ([el hub](/es/mods/mastermind/the-hub/)). Un permiso se decide en el hook `classic.PermissionRequest`, una pregunta en `tool.call`.

### El permiso, paso a paso

El hook se dispara cuando Claude Code está a punto de preguntarte, después de aplicar sus reglas y su modo. El orden de comprobaciones del mod en `hooks/register.tsx` es:

1. **Un archivo que adjuntó la ventana.** Un `Read` de un archivo de la carpeta de adjuntos se permite sin preguntar. Mira la regla de adjuntos más abajo.
2. **El resumen.** `permissionSummary` construye lo que aprobarías: para un comando de shell solo, el comando; para cualquier otra cosa, el nombre de la herramienta y toda la entrada como JSON. Si no cabe en 2000 caracteres, no hay resumen. Decide el aviso habitual, nunca una ventana o una voz que vio una parte. El comentario dice por qué: "a yes approves all of the input, so all of it is shown" (un sí aprueba toda la entrada, así que se muestra toda).
3. **La herramienta de preguntas.** `AskUserQuestion` tiene su propio permiso, que se queda con el aviso de Claude. Sus respuestas se piden en `tool.call`, así que un permitir de la ventana aquí la aprobaría sin respuesta.
4. **La guarda del hub.** Una llamada que nombra los archivos o el puerto del propio hub va al aviso habitual. Mira más abajo.
5. **La espera.** Solo ahora corre `askByVoice`. El nombre es antiguo: sirve igual a la tarjeta y a la voz.

### La espera

`askByVoice` le pregunta al hub si la ventana está abierta (`GET /window`). La ventana late cada 3 segundos, y el hub la cuenta como abierta durante 10 segundos tras su último latido. Si no está abierta, la respuesta es `undefined` y aparece el aviso habitual.

Si está abierta, el mod envía la pregunta (`POST /asks`, con `openEnded: true`, que le dice a la ventana que no hay cuenta atrás) y le pregunta al hub en **rondas de 25 segundos** (`GET /asks/<id>?wait=25000`, ya que el hub responde como mucho en 30 segundos). Entre rondas comprueba que la ventana sigue abierta y que el turno sigue corriendo. El bucle se detiene cuando ocurre una de estas:

- La pregunta se responde.
- La ventana se cierra.
- El turno termina.

Pase lo que pase, la pregunta se retira con `DELETE /asks/<id>` en un `finally`. Mientras espera, la sesión informa `waiting`, así que la fila de la conversación en la ventana dice `TE NECESITA`.

### Qué cuenta como respuesta

Solo decide una respuesta simple. Para un permiso la respuesta debe ser exactamente `allow` o `deny`. Un deny lleva un motivo; si la respuesta no trae ninguno, recibe `Denied by voice in Narsil Mastermind.`, y el propio Denegar de la ventana envía `Denied from the Narsil Mastermind window.`. Cualquier otra cosa, como una respuesta con otra forma, un hub caído o uno lento, es `undefined`, y aparece el aviso habitual. Un fallo nunca se convierte en un permitir.

Para una pregunta, las respuestas deben cubrir **todas** las preguntas hechas, cada una con texto, y nada más. La respuesta vuelve como el resultado de la herramienta, `{ result: { questions, answers } }`, y el diálogo del motor nunca se abre. Una respuesta a una pregunta que nadie hizo, o una que deja fuera una, abre el diálogo habitual.

### Qué deja responder el hub

El hub responde a un permiso solo para una petición que lleve la clave de la ventana (`POST /asks/<id>/reply`). El token solo, que tiene toda sesión, no responde nada ni pone nada en cola. Los mods firman sus peticiones, y el hub se prueba a sí mismo en sus respuestas, así que un programa que tomó el puerto del hub mientras no corría ningún hub no aprende ningún token y no puede responder por el hub. Una respuesta sin la prueba cuenta como un hub caído, y aparece el aviso habitual.

Son secretos locales, y ninguna guía de aquí te pide escribir uno:

- **El token** se crea una vez, se guarda en el almacén del mod, y el hub lo escribe en `hub.json` en su carpeta de estado (`%LOCALAPPDATA%\narsil-mastermind` por defecto). Nunca sale del ordenador. El README no describe ningún comando de rotación.
- **La clave de la ventana** la crea la ventana una vez y se guarda cifrada para tu usuario de Windows (`window-key` en la carpeta de datos de la propia ventana). El hub guarda solo su hash y la olvida al cerrarse.
- Las claves de los servicios de voz son otro asunto: [claves y privacidad](/es/mods/mastermind/keys-and-privacy/).

### La guarda del hub

`hooks/hub-guard.ts` existe por una razón. Con el token en `hub.json`, una sesión podría pedirle al hub sus propios permisos. Así que una llamada cuya entrada nombra cualquiera de estos la pregunta el propio aviso de Claude, nunca a través de la ventana o de la voz:

- `hub.json`.
- El almacén de los mods (`.claude\plugins\store`, donde se guarda el token).
- Un archivo de la carpeta de estado del hub que no sea un adjunto.
- El puerto del hub en este ordenador: `127.0.0.1:47290`, `localhost:47290` o `[::1]:47290`.

El README enuncia el límite: la guarda "reads the input as written, so a path or address put together by a script is not seen." (lee la entrada tal como está escrita, así que una ruta o dirección armada por un script no se ve.) Es una barrera contra el caso simple, no contra un script que construye la ruta.

### La regla de adjuntos

Los archivos que adjuntas en el chat son copias en una carpeta. `hooks/attachments.ts` deja que Claude haga `Read` de un archivo de ahí sin preguntar, solo cuando se cumple todo esto:

- Está directamente en la carpeta de adjuntos, no debajo ni al lado.
- Su nombre son solo letras, dígitos, puntos, guiones y guiones bajos, como los escribe la ventana.
- La ruta tiene unidad, ningún `..`, ningún flujo y ningún prefijo `\\?\`.
- No es un nombre de dispositivo de Windows como `CON`, `NUL` o `COM1`.

Cualquier otra herramienta sobre esa carpeta, o cualquier otro archivo, se pregunta como siempre. El README admite un límite: la comprobación lee la ruta tal como está escrita y no sigue enlaces, así que un enlace que alguien hizo en esa carpeta también se leería. Hacer uno es en sí un comando que Claude pregunta.

## Constrúyelo con Claude

Pídele a Claude la espera, no un sistema de permisos nuevo. Lo difícil son los caminos de fallo: cada uno debe acabar en el aviso habitual.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi plugin de Claude Code `my-approvals`, en el hook `classic.PermissionRequest`, pregunta a mi servidor local si mi ventana está abierta. Si lo está, envía el permiso (nombre de la herramienta y toda la entrada como texto, solo si tiene menos de 2000 caracteres) y espera la respuesta en rondas de 25 segundos, sin límite de tiempo total, mientras la ventana siga abierta y el turno siga corriendo. Devuelve `{ decision: { behavior: 'allow' } }` solo cuando la respuesta sea exactamente `allow`, y un deny con motivo solo cuando sea exactamente `deny`. En cualquier otro caso, incluido un servidor fallido o lento, devuelve `next(e)` para que aparezca el aviso propio de Claude. Retira siempre la pregunta al terminar. Salta la ventana para cualquier llamada cuya entrada mencione el puerto del propio servidor o su archivo de estado. Antes de escribir nada, consulta la skill `plugin-authoring` para la API exacta de hooks; no inventes llamadas. Pruebas: ventana cerrada, ventana que se cierra a mitad de espera, una respuesta que no es ni allow ni deny, un servidor caído y un comando de 3000 caracteres.

### Qué revisar en la respuesta de Claude

1. El hook devuelve un allow solo para un `allow` literal del servidor. Todo lo demás devuelve `next(e)`.
2. Con la ventana cerrada, nada espera: el aviso habitual aparece de inmediato.
3. La espera tiene rondas más cortas que el tope del servidor, y comprueba entre rondas que la ventana está abierta y el turno sigue corriendo.
4. La pregunta se retira en todos los caminos, incluidos los errores.
5. Un comando demasiado largo para mostrarse entero nunca se ofrece a la ventana.
6. Una llamada que nombra el puerto o el archivo del propio servidor va al aviso habitual.
7. Para preguntas, se rechaza una respuesta que deja fuera una.

Si una comprobación falla, dile a Claude lo que ves: "una ventana cerrada deja el permiso esperando 30 segundos".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/mod-bridge.md` en narsil-mastermind guarda la decisión del autor en su spec S5 y su registro L2. La primera versión era una espera con límite de tiempo. La opción que eligió el autor, como la cita el registro de tareas, dice:

> "Si la ventana está abierta, espera tu respuesta por voz hasta 30 s y después muestra el aviso nativo para que hagas clic. Sin ventana, muestra el aviso nativo de inmediato."

La entrada de registro L2 (2026-12-04) recoge la elección como `"Si la 1"`.

`odd/tasks/window.md` registra la elección para las tarjetas (L3, 2026-12-04): `"Mostrarlos con botones (Recomendado)"`. Las dos restricciones detrás del lado de la voz vienen del resumen en `docs/project/PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." e "Ignora el audio de fondo."

#### Reconstrucción a partir del historial de commits

La regla de sin límite no está registrada como una petición. Llegó en dos commits:

- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit" (dejar que las preguntas esperen una respuesta hablada sin límite de tiempo). Su mensaje: "While the window is open, a session waits for the answer to Claude's question as long as it takes, asking the hub in 25 s rounds; it stops when the window closes or the turn ends." (Mientras la ventana está abierta, una sesión espera la respuesta a la pregunta de Claude lo que haga falta, preguntando al hub en rondas de 25 s; se detiene cuando la ventana se cierra o el turno termina.)
- `c246f4b` (2026-12-06) "feat: let a permission wait for the window's card with no time limit" (dejar que un permiso espere la tarjeta de la ventana sin límite de tiempo).

La guarda llegó después, como `06bb397` (2026-12-13) "fix(mod): ask calls on the hub's own files or port natively, never through the window" (preguntar de forma nativa las llamadas sobre los archivos o el puerto del propio hub, nunca a través de la ventana). Las peticiones firmadas y la clave de la ventana llegaron el mismo día: `21bb12d` (2026-12-13) "sign the mod's requests so a program on the hub's port gets no token and approves nothing" (firmar las peticiones del mod para que un programa en el puerto del hub no reciba ningún token y no apruebe nada) y `5d443e4` (2026-12-13) "take a reply or a message for a session only with the window's own key" (tomar una respuesta o un mensaje para una sesión solo con la clave propia de la ventana).

La regla de adjuntos es `0213d73` (2026-12-07), y `8af071c` añadió "refuse device names" (rechazar nombres de dispositivo).

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Tu propia versión puede diferir y seguir siendo correcta.

De `hooks/register.tsx`, las rondas de la espera:

```ts
for (;;) {
  const waited = await hubFetch($, `/asks/${id}?wait=${ASK_ROUND_MS}`, {
    timeoutMs: ASK_ROUND_MS + 5000,
  })
  state = waited.ok ? parse(waited.text) : undefined
  if (state?.status !== 'pending') break
  await $.clock.sleep(ROUND_PAUSE_MS).catch(() => undefined)
  if (turnsEnded !== turn || !(await isWindowOpen($))) break
}
```

Del mismo archivo, solo decide un allow o un deny literal:

```ts
function permissionDecision(reply: Record<string, unknown>): Decision | undefined {
  if (reply.decision === 'allow') return { decision: { behavior: 'allow' } }
  if (reply.decision !== 'deny') return undefined
```

Y el orden del hook, de `classic.PermissionRequest`:

```ts
if (summary === undefined || e.tool_name === 'AskUserQuestion') return next(e)
if (await namesHub($, e.tool_input).catch(() => true)) return next(e)
const voice = await askByVoice(
  $,
  { kind: 'permission', tool: e.tool_name, summary },
  permissionDecision,
).catch(() => undefined)
return voice ?? next(e)
```

Fíjate en el `.catch(() => true)` de la guarda: cuando la propia comprobación falla, la llamada se trata como si tocara el hub.

## Errores comunes y cómo probarlo

Vienen del código, de sus pruebas y de los propios hallazgos del registro de tareas:

- **Cortar un comando largo.** El registro de tareas recoge un fallo que encontró su verificador independiente: un comando de más de 2000 caracteres se cortaba en silencio, "so a spoken yes approved what nobody heard" (así que un sí hablado aprobaba lo que nadie oyó). Ahora no hay resumen y decide el aviso habitual.
- **Esperar con la ventana cerrada.** Comprueba primero la ventana. Si no, una ventana cerrada retrasa cada aviso.
- **Una espera que nunca termina.** Comprueba entre rondas que la ventana está abierta y el turno sigue corriendo.
- **Tratar "no allow" como "deny".** Cualquier cosa que no sea una respuesta literal debe caer al aviso habitual.
- **Dejar la pregunta en el hub.** Retírala en un `finally`.
- **Una pregunta respondida a medias.** Exige una respuesta para cada pregunta.
- **Abrir una vía para responder a tus propios permisos.** Mantén las llamadas sobre los archivos y el puerto del propio hub fuera del alcance de la ventana, y sé consciente de que un script aún puede construir una ruta.

Para probarlo, `claude plugin test .` ejecuta `hooks/register.test.tsx` y `hooks/attachments.test.ts`. Lee estos nombres: "a permission waits for its reply as long as the window is open, with no time limit" (un permiso espera su respuesta mientras la ventana esté abierta, sin límite de tiempo), "a permission still unanswered when the window closes withdraws the ask and shows the native prompt" (un permiso aún sin responder cuando la ventana se cierra retira la pregunta y muestra el aviso nativo), "a reply that is neither allow nor deny shows the native prompt" (una respuesta que no es ni allow ni deny muestra el aviso nativo), "with the window closed, the native prompt shows at once and no ask opens" (con la ventana cerrada, el aviso nativo aparece de inmediato y no se abre ninguna pregunta), "a permission too long to show whole goes to the native prompt, never to the voice" (un permiso demasiado largo para mostrarse entero va al aviso nativo, nunca a la voz), "a question still unanswered when the turn ends is withdrawn" (una pregunta aún sin responder cuando termina el turno se retira), "a program that took the hub's port gets no token, approves no permission and dictates no prompt" (un programa que tomó el puerto del hub no recibe ningún token, no aprueba ningún permiso y no dicta ningún prompt) y "nothing outside the folder, below it, or reached by a trick counts as attached" (nada fuera de la carpeta, debajo de ella o alcanzado con un truco cuenta como adjunto). El registro de tareas dice también qué no se comprobó en una sesión real: si el aviso habitual permanece oculto durante la espera.

## Para ir más lejos

- Aprobar un permiso diciendo `Confirmo`, y qué hace que el audio de fondo no apruebe nada: [aprobar con la voz](/es/mods/mastermind/approving-by-voice/).
- Algunos avisos son tarjetas de la propia app de Claude, como iniciar una sesión en otra carpeta. Los hooks no pueden verlas, así que nunca se aprueban por voz ni por la ventana. [La ventana](/es/mods/mastermind/the-window/) muestra lo que la sesión espera.
- Las claves de los servicios de voz y qué sale del ordenador: [claves y privacidad](/es/mods/mastermind/keys-and-privacy/).
- El chat que está junto a las tarjetas: [chat y prompts](/es/mods/mastermind/chat-and-prompts/).

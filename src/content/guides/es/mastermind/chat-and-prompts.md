---
title: Chat y prompts
description: 'Cómo se reconstruye el chat de la ventana desde la conversación, cómo llegan a la sesión tus prompts escritos o dictados, y la respuesta en vivo, los comandos slash, Detener y los adjuntos.'
route: mastermind
order: 6
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/chat.ts
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: hooks/chat.test.ts
  - repo: mastermind
    path: app/attachments.cjs
  - repo: mastermind
    path: app/renderer/view.js
  - repo: mastermind
    path: app/renderer/attachments.js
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

Bajo [el mapa mental](/es/mods/mastermind/mind-map/), la ventana tiene un chat. Muestra la conversación que elegiste en la lista de conversaciones: tus mensajes como los escribiste, y las respuestas de Claude como las lee Markdown (encabezados, negrita, código, listas, citas, tablas). Su caja envía un prompt a esa conversación, y no necesitas tener la app de Claude delante para hacerlo.

Lo que puedes hacer desde el chat:

- **Escribir un prompt.** Enter envía, Shift+Enter empieza una línea nueva, y la caja crece hasta unas ocho líneas. El prompt va a la sesión como si lo hubieras escrito en Claude.
- **Ver la respuesta mientras se escribe.** Mientras corre un turno, una última burbuja tenue con un cursor muestra el texto que Claude está escribiendo. Desaparece cuando la respuesta llega al chat.
- **Ver tu cola.** Un mensaje que aún espera aparece como una burbuja tenue marcada `En cola`. Un lápiz lo devuelve a la caja para editarlo, y una cruz lo cancela.
- **Ejecutar un comando slash.** Escribe `/` al principio y la ventana lista hasta ocho comandos que coincidan sobre la caja.
- **Detener y reanudar.** Un cuadrado rojo detiene el turno en curso. Después un botón de play envía `Continúa donde lo dejaste.`, y la sesión dice `detenida`.
- **Aceptar una sugerencia.** Con la caja vacía, una conjetura de tu siguiente mensaje aparece tenue en ella. La flecha derecha o Tab la pone en la caja.
- **Adjuntar archivos.** Un botón de clip, arrastrar y soltar, o pegar.
- **Copiar.** Un botón en cada mensaje lo copia tal como está escrito, y uno en cada bloque de código copia solo el código.

Dictar un prompt por voz usa el mismo camino que escribirlo. Esa parte está en el [dictado](/es/mods/mastermind/dictation/).

## Cómo funciona por dentro

La ventana nunca habla con Claude. El chat es una vista de lo que el mod de cada sesión informa al hub, y la caja solo añade a una cola que el mod lee. Mira [el hub](/es/mods/mastermind/the-hub/) para el servidor y [la ventana](/es/mods/mastermind/the-window/) para la app.

### El chat se reconstruye a partir de la conversación

El hub guarda el chat en memoria. Cuando se reinicia, o cuando empiezas una sesión que ya estaba en marcha antes, esa memoria está vacía. Así que el mod la reconstruye a partir de la propia conversación. `hooks/chat.ts` es puro: toma los mensajes de la sesión (leídos con `$.session.messages`) y devuelve las entradas.

- Cada mensaje tuyo cuenta, y también la **última respuesta de cada turno**.
- Los resultados de herramientas, las notificaciones de tareas, los recordatorios del sistema, el resumen de una conversación anterior y las líneas de comandos se dejan fuera. Un texto que empieza por `<` no es un mensaje tuyo.
- Un turno que aún corre no tiene respuesta todavía.
- Se conservan las 200 más recientes, y todo el cuerpo debe caber bajo el límite de petición del hub, así que las entradas más antiguas se descartan hasta que quepa.

La reconstrucción corre cuando se carga el mod (una conversación iniciada, reanudada o recargada) y siempre que el hub responde a un informe con `201`, que significa "no conocía esta sesión". Reemplaza lo que el hub tenía. Después, las entradas nuevas llegan en vivo: tu mensaje al empezar un turno y la respuesta de Claude al terminarlo. Lo que el hub olvida, como las acciones de Claude entre dos mensajes, no vuelve con una reconstrucción.

### Tus prompts pasan por una cola

La caja envía el texto a `POST /sessions/<id>/prompts`. El hub pone en cola hasta 50 por sesión y rechaza más con `429`. Esa llamada necesita la clave propia de la ventana, así que nada salvo la ventana puede poner un prompt en cola (mira [permisos y preguntas](/es/mods/mastermind/permissions-and-questions/)).

El mod lee la cola en cada latido (cada 5 segundos) y envía cada prompt, en orden, con `$.prompt.submit` y `asUser: true`, de modo que Claude lo trata como un mensaje tuyo. Cuando la sesión está parada, cada uno inicia un turno. Mientras corre un turno de la conversación principal, una segunda comprobación cada segundo deja que un mensaje entre en ese turno tras las llamadas a herramientas en curso (`wait: false`), como hace en la app un mensaje escrito a mitad de turno. El turno de un subagente por sí solo no toma ninguno. Un mensaje que entra en un turno en marcha se muestra en el chat al entrar, y no otra vez si luego inicia un turno propio.

Mientras los prompts esperan en el hub, la ventana los muestra tras el chat como `En cola`. El lápiz y la cruz llaman al `DELETE /sessions/<id>/prompts/<promptId>` del hub. Una vez que el mod ha tomado un mensaje, no se puede recuperar desde la ventana.

### La respuesta en vivo

Mientras corre un turno de la conversación principal, el mod envía el texto que Claude está escribiendo a `POST /sessions/<id>/live` cada medio segundo. La ventana lo lee dos veces por segundo. El hub lo guarda solo en memoria, y lo borra cuando la respuesta llega al chat. La voz sigue leyendo solo la respuesta terminada.

### Comandos slash

Con su primer informe, el mod envía los comandos slash de la sesión, de `$.command.list()`. Un mensaje de la ventana que empieza con una barra y nombra uno de ellos se ejecuta con `$.command.run`. No va a Claude. Su línea se muestra en el chat, y bajo ella lo que imprimió el comando. Uno enviado mientras corre un turno espera en el hub a que el turno termine. Un nombre que la sesión no tiene se responde en el chat: `No hay ningún comando /x en esta sesión.`

### El prompt sugerido

Tras cada turno de la conversación principal, mientras la ventana está abierta, el mod le pide a Haiku una línea corta con tu probable siguiente mensaje, a partir de tu último mensaje y la respuesta de Claude. La app de Claude recibe su propia conjetura del motor por un canal que ningún hook oye, así que esto es **una petición más a Haiku por turno, contada en el coste de la sesión**. Una conjetura que falla, o que llega cuando ya empezó otro turno, se descarta. Si el motor ofrece una mediante `prompt.suggest`, se toma esa en su lugar.

### Detener y Reanudar

Mientras corre el turno de la conversación principal, el informe dice `running`, y el mod le pregunta al hub cada segundo si se pulsó el Detener de la ventana. Si es así, termina el turno con `$.turn.abort`. Un turno detenido así, o con Esc, deja la sesión en `paused` hasta su siguiente turno, así que la ventana ofrece Reanudar.

### Adjuntos

Un mod no puede poner los bytes de un archivo en un prompt. Así que el proceso principal de la ventana copia cada archivo a una carpeta de adjuntos con un nombre sencillo, y el mensaje lista las rutas tras tu texto: `Adjuntos (ábrelos con Read): …`. Claude los abre con `Read`, que muestra imágenes y PDF.

- Hasta 10 archivos por mensaje. Un archivo de más de 30 MB, una carpeta, o una imagen pegada que no sea PNG, JPEG, GIF o WebP no se adjunta, y una nota bajo el chat dice por qué.
- Las copias adjuntadas hace más de 7 días se eliminan cuando se abre la ventana y antes de cada copia nueva.
- La carpeta es la carpeta de estado del hub más `attachments` (`%LOCALAPPDATA%\narsil-mastermind\attachments` por defecto).
- El mod deja que Claude lea esa carpeta, y nada más a su alrededor, sin preguntar. La regla exacta está en [permisos y preguntas](/es/mods/mastermind/permissions-and-questions/).

## Constrúyelo con Claude

Pídele a Claude el chat en el orden en que realmente funciona: la vista es una copia, la cola es la verdad. Si Claude deja que la ventana hable directamente con la sesión, pierdes seguridad y orden.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi plugin de Claude Code `my-chat`, añade un chat que una ventana local aparte pueda leer y escribir a través de un pequeño servidor local. En un hook `turn.start` envía `{ from: 'you', text }`, y en `turn.complete` envía `{ from: 'claude', text: lastAnswer }`, ambos sin esperar. Cada 5 segundos, toma los prompts en cola del servidor, el más antiguo primero, y envía cada uno con `$.prompt.submit({ text, asUser: true })`; si un turno está corriendo, pasa `wait: false` para que entre en ese turno. Añade una función `chatFromMessages` en su propio archivo que reconstruya el chat a partir de `$.session.messages`: conserva tus mensajes y la última respuesta de cada turno, descarta resultados de herramientas, recordatorios y notificaciones, y conserva las 200 más recientes. Llámala cuando se cargue el plugin. Antes de escribir nada, consulta la skill `plugin-authoring` para la API exacta de hooks y de las llamadas `$.prompt`, `$.session` y `$.turn`; no inventes ninguna. Prueba `chatFromMessages` con una conversación que tenga resultados de herramientas y un turno en marcha.

### Qué revisar en la respuesta de Claude

1. La ventana nunca llama a Claude. Envía al servidor y el mod hace el envío.
2. El mod envía con `asUser: true`, y con `wait: false` solo mientras corre su propio turno.
3. La reconstrucción conserva tus mensajes y la última respuesta de cada turno, y deja fuera los resultados de herramientas y los recordatorios.
4. Un turno que aún corre no tiene todavía respuesta en el chat reconstruido.
5. La cola tiene un límite y una manera de recuperar un mensaje.
6. Un prompt escrito mientras corre un turno no inicia un segundo turno encima de él.

Si una comprobación falla, dile a Claude lo que ves: "el chat reconstruido muestra cada resultado de herramienta como un mensaje".

### Cómo lo pidió el autor

El chat es parte del diseño que `docs/project/PROJECT.md` registra en la idea `dzdprx`. Sus últimas palabras:

> "y el chat con su cuadro de texto como en la app."

Las funciones posteriores del chat están registradas en un solo lugar: los adjuntos. El mismo archivo guarda la idea `3sbj0k`:

> "Adjuntos desde Mastermind: 📎, arrastrar y pegar en el chat, y por voz «agrega un pantallazo de Chrome» o «agrega el archivo informe de Descargas». Cada archivo se copia a una carpeta propia y su ruta va con el mensaje; Claude solo puede leer esa carpeta sin preguntar."

Y el paso 12 del plan en el mismo archivo ordena el trabajo: "primero 📎, arrastrar y pegar en el chat de la ventana (...); después pantallazos y archivos por voz".

El registro de `odd/tasks/window.md` tiene una spec para el chat, S6, pero la escribió el agente, así que no se cita aquí como del autor.

#### Reconstrucción a partir del historial de commits

Las demás funciones no tienen una petición registrada, solo commits en narsil-mastermind:

- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none" (reconstruir el chat de una conversación a partir de sus propios mensajes cuando el hub no tiene ninguno), y `2d0d401` "fix: rebuild a conversation's chat whenever the mod loads" (reconstruir el chat de una conversación siempre que se cargue el mod). El mensaje del segundo dice por qué: "A conversation the hub already knew never got its chat rebuilt" (a una conversación que el hub ya conocía nunca se le reconstruía el chat).
- `5f12803` (2026-12-10) "feat: stop and resume a conversation from the window" (detener y reanudar una conversación desde la ventana).
- `c66ef9f` (2026-12-11) "feat: offer the Claude app's suggested prompt in the window's chat" (ofrecer el prompt sugerido de la app de Claude en el chat de la ventana), luego `d4566c0` (2026-12-13) "feat: guess your next message with Haiku after each turn, for the window's chat box" (adivinar tu siguiente mensaje con Haiku tras cada turno, para la caja del chat de la ventana).
- El 2026-12-12: `40adc1d` "send the window's messages into the running turn" (enviar los mensajes de la ventana al turno en marcha), `7041eda` "show Claude's reply in the window's chat as it is written" (mostrar la respuesta de Claude en el chat de la ventana mientras se escribe), `e63335d` "show Claude's actions in the window's chat, and keep a longer history" (mostrar las acciones de Claude en el chat de la ventana, y conservar un historial más largo), `120f727` "run the session's slash commands from the window" (ejecutar los comandos slash de la sesión desde la ventana) y `3dec3d8` "show the messages waiting in the hub in the window's chat, to edit or cancel them" (mostrar en el chat de la ventana los mensajes que esperan en el hub, para editarlos o cancelarlos).
- `0213d73` (2026-12-07) "feat: attach files to a message from the window" (adjuntar archivos a un mensaje desde la ventana).

## Código de referencia

Estos extractos se citan tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Tu propia versión puede diferir y seguir siendo correcta.

De `hooks/chat.ts`, lo que conserva la reconstrucción:

```ts
export function chatFromMessages(messages: readonly Message[], options: { isTurnRunning?: boolean } = {}): ChatEntry[] {
  const chat: ChatEntry[] = []
  let answer: string | undefined
  const closeTurn = () => {
    if (answer !== undefined) chat.push({ from: 'claude', text: answer })
    answer = undefined
  }
```

De `hooks/register.tsx`, cómo entra un prompt en cola, en un turno en marcha o como uno nuevo:

```ts
if (!isInTurn) {
  await $.prompt.submit({ text, asUser: true })
  continue
}
await $.prompt.submit({ text, asUser: true, wait: false })
chatMidTurn($, text)
```

Y el Detener, que termina el turno solo mientras es el de la propia sesión:

```ts
if (!held || typeof held !== 'object' || (held as { stop?: unknown }).stop !== true) return
if (mainTurn === turnId) await $.turn.abort({ turnId })
```

## Errores comunes y cómo probarlo

Vienen del código y de las pruebas del mod:

- **Mostrar un resultado de herramienta como un mensaje.** La reconstrucción debe descartar resultados, recordatorios y notificaciones de tareas. Pruébalo con una conversación que tenga los tres.
- **Reconstruir solo una vez.** A una conversación que el hub ya conocía una vez nunca se le devolvió el chat. Reconstruye cuando se carga el mod y cuando el hub dice que no conoce la sesión.
- **Iniciar un segundo turno.** Mientras corre un turno, un mensaje debe entrar en él, no poner en cola uno nuevo detrás. Un mensaje que entra y luego también inicia su propio turno debe mostrarse una vez.
- **Una semilla demasiado grande para el hub.** Descarta las entradas más antiguas hasta que el cuerpo quepa, como hace `fitting`.
- **Ocultar el coste de la conjetura.** El prompt sugerido es una petición extra al modelo por turno. Dilo.
- **Leer un adjunto desde cualquier sitio.** La ventana copia los archivos a una carpeta con nombres sencillos. No dejes pasar una ruta fuera de ella.

Para probarlo, `claude plugin test .` ejecuta `hooks/chat.test.ts`: "the chat is each of your messages and the turn's last answer, as the window shows it" (el chat es cada uno de tus mensajes y la última respuesta del turno, como la muestra la ventana), "a task notification, a summary of an earlier conversation and a command line are no message of yours" (una notificación de tarea, un resumen de una conversación anterior y una línea de comando no son mensajes tuyos) y "a turn still running has no answer yet, and the newest 200 are kept" (un turno que aún corre no tiene respuesta todavía, y se conservan las 200 más recientes). `hooks/register.test.tsx` tiene "dictated prompts are submitted in order, as your own words, at the next beat" (los prompts dictados se envían en orden, como palabras tuyas, en el siguiente latido), "while a turn runs, a message from the window enters it within a second and shows in the chat" (mientras corre un turno, un mensaje de la ventana entra en él en un segundo y se muestra en el chat) y "a stop from the window ends the running turn within a second, and the session reports it stopped until its next turn" (un detener desde la ventana termina el turno en marcha en un segundo, y la sesión informa de que está detenida hasta su siguiente turno).

## Para ir más lejos

- La guía siguiente cubre lo otro que la ventana responde por ti: [permisos y preguntas](/es/mods/mastermind/permissions-and-questions/).
- Tu voz puede escribir en la misma caja: [dictado](/es/mods/mastermind/dictation/), y la ventana leyéndote las respuestas: [lectura en voz alta](/es/mods/mastermind/reading-aloud/).
- Una sesión puede mantener una lista de pasos y avisos junto al chat: [plan y avisos](/es/mods/mastermind/plan-and-warnings/).
- Las acciones entre dos mensajes se muestran como una sola fila en el chat: cerrada, cuántas y la última, con ✓, ✗, ⊘ o … para una que aún corre. Al abrirla lista cada acción, y la de un subagente se marca `Agente:`.

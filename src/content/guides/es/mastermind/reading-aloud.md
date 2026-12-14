---
title: Lectura en voz alta
description: 'Cómo la ventana de Narsil Mastermind lee en voz alta respuestas, informes, avisos y una tarjeta de puesta al día con Fish Audio, con un modelo gratuito primero y uno de pago como respaldo.'
route: mastermind
order: 10
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/renderer/speech.js
  - repo: mastermind
    path: app/renderer/briefing.js
  - repo: mastermind
    path: app/presence.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-output.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Qué hace

La ventana te habla de vuelta. Lee con una voz de Fish Audio, así que todo suena igual. Lo que lee:

- **Las respuestas nuevas de la sesión mostrada**, como un breve resumen hablado de una a tres frases, sin títulos, rutas, nombres de archivo ni código.
- **Un informe** (una respuesta en el formato de informe, mira la guía 13) con la decisión primero: quién es y cómo está, luego la decisión que necesita de ti, luego el resumen.
- **Un aviso nuevo**, una vez: el freno de gasto, una sesión que te espera, una CI que falla, una rama por detrás (guía 14).
- **Otra sesión que termina o falla**, en pocas palabras, mientras miras una distinta.
- **Un permiso o una pregunta que te espera**, antes que todo lo demás (guía 11).
- **"Mientras no estabas…"**, una tarjeta que dice qué cambió cuando vuelves.

El botón del altavoz junto al micrófono silencia todo eso y detiene lo que se está leyendo. Sigue silenciado entre reinicios. Pulsar el micrófono, o decir "Narsil" cuando la ventana está en silencio, también detiene la lectura y abre un dictado (guía 9).

La lectura necesita una clave de API de Fish Audio. La guía [Claves y privacidad](/es/mods/mastermind/keys-and-privacy/) cubre su permiso, dónde vive y cómo revocarla. Sin ella, la primera lectura lo dice y no se lee nada.

## Cómo funciona por dentro

### Dos modelos, un respaldo

`app/voice/speech.cjs` envía cada trozo de texto al texto a voz de Fish Audio (`POST https://api.fish.audio/v1/tts`), con la clave como token bearer y el modelo en una cabecera, y recibe un MP3. La página nunca guarda la clave.

El modelo gratuito, `s3-pro-free` (uso razonable), lee primero. Cuando lo rechaza con un 429 o un 402, el modelo de pago, `s3-pro` (unos 15 USD por millón de caracteres, como dice el README), lee ese trozo y sigue leyendo durante una hora. Luego se vuelve a probar el gratuito. Si el de pago también falla, el siguiente trozo vuelve a pedírselo al gratuito. La nota bajo el chat dice cuándo ocurre el cambio: `El modelo gratis de Fish Audio no respondió: leo con el de pago.` y `Fish Audio vuelve a leer con el modelo gratis.`.

La voz es una de la biblioteca de Fish Audio, elegida por el id de su dirección (`fish.audio/m/<id>`, 32 caracteres), en `MASTERMIND_TTS_VOICE` o `fish-voice.txt`. Sin una, Fish Audio elige la suya.

### Trozos de 300 caracteres

La página divide una lectura en los finales de frase en trozos de como mucho 300 caracteres, y pide el siguiente mientras suena uno, como mucho dos a la vez. El tamaño es una elección medida. El mensaje del commit dice que el modelo gratuito tardaba más de 30 segundos con trozos cercanos a 1.200 caracteres, así que la ventana los descartó; con 300 caracteres un trozo tarda de 6 a 11 segundos y dura de 15 a 29 segundos de voz, así que el siguiente está listo antes de que acabe el actual. Una frase termina en sus signos seguidos de un espacio, así que `README.md` no se lee como "README. md".

### El resumen: Haiku, una llamada por turno

Leída entera, una respuesta lleva sus títulos, rutas y listas a la voz. Así que tras cada turno de la conversación principal, mientras la ventana está abierta, el mod le pide a Haiku un resumen (`hooks/speak.ts`). Su instrucción dice que responda con una a tres frases cortas en el idioma de la respuesta, con lo que se hizo o encontró y cualquier pregunta que la respuesta te haga, conservada como pregunta. No debe usar encabezados, listas, Markdown, código, rutas, nombres de archivo, enlaces ni identificadores, y debe responder `NONE` cuando no haya nada que valga la pena decir.

Es una llamada por turno y se cuenta en el coste de la sesión. La ventana espera hasta 20 segundos por ella. Sin una, porque Haiku falló o es lento, lee las dos primeras frases de la respuesta, sin títulos, rutas ni nombres de archivo.

### Informes, decisión primero

Un informe no se resume. La ventana lee sus propias líneas: el nombre de la sesión y su estado (`necesita una decisión`, `terminó`…), luego `DECISION` salvo que sea "none", luego `SUMMARY`, y nada más. Por ejemplo, en la comprobación de extremo a extremo del registro de tareas: `e2e necesita una decisión. ¿Sigo con el paso 9? (Sí / No). El paso 8 está listo.` Poner la decisión primero significa que puedes dejar de escuchar tras una frase.

### Lo que no se lee

Lo que ya está ahí cuando se abre la ventana, o cuando cambias de sesión, no se lee como noticia. Tampoco un chat que una sesión reconstruye (cuando empieza, se reanuda o se recarga, o el hub se reinicia), que ya es antiguo. Elegir una sesión en Conversaciones, o por voz, lee su última respuesta a propósito. Los bloques de código, las tablas, las direcciones de enlaces y las rutas largas se saltan.

### Otras sesiones y avisos

Mientras miras una sesión, la ventana dice cuándo otra termina (`pet terminó.`) o falla (`pet tiene un error.`). Una que espera un permiso, una pregunta o una decisión se lee desde Avisos: `pet espera una decisión.` Los avisos se leen cuando aparecen, una vez.

### "Mientras no estabas…"

Cuando vuelves al ordenador, tras 15 minutos sin usarlo, un bloqueo o una suspensión (`app/presence.cjs`), o cuando abres la ventana, una tarjeta sobre el mapa dice qué cambió desde que te fuiste, y la ventana la lee. Se construye con plantillas simples en `app/renderer/briefing.js`, sin modelo, en este orden: lo que te espera, las sesiones que terminaron, salieron del hub, fallaron o se abrieron, los pull requests cuya CI falla, los cuya CI pasó y esperan tu revisión, luego los límites. Mientras estás aquí, la ventana anota las sesiones cada minuto y compara con la nota de cuando te fuiste. Cuando no cambió nada no hay tarjeta. La tarjeta se cierra con `Entendido`.

### La ventana no se oye a sí misma

Mientras la ventana lee, y durante 3 segundos después, "Narsil" no abre ningún dictado (guía 8), así que su propia voz no puede abrir uno. Una lectura nunca dice "Confirmo". Mientras una pregunta espera "Confirmo" o su respuesta, el resto de la lectura espera.

## Constrúyelo con Claude

Pídele a Claude un altavoz con respaldo. Lo que importa es la cola, el tamaño del trozo y que la clave se quede fuera de la página.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi app de Electron, añade un `speech.cjs` para el proceso principal con una función `say(text)` que la página pueda llamar. Envía el texto a `https://api.fish.audio/v1/tts` con `authorization: Bearer <key>` y una cabecera `model`, cuerpo `{ text, format: "mp3", reference_id? }`, y devuelve el audio en base64. Lee la clave de `FISH_API_KEY`, y si no de la primera línea de `fish-key.txt`, en cada llamada. Usa primero el modelo `s3-pro-free`; cuando responda 402 o 429, usa `s3-pro` para ese trozo y durante una hora, y luego vuelve a probar el gratuito. Rechaza las redirecciones, para que la clave nunca siga una. Permite como mucho dos peticiones a la vez. Nunca pongas la clave en un error. En la página, una cola divide una lectura en los finales de frase en trozos de como mucho 300 caracteres y pide el siguiente mientras suena uno. Prueba el respaldo con un servidor falso en 127.0.0.1 que responda 429.

### Qué revisar en la respuesta de Claude

1. La clave se lee en el proceso principal y no aparece en ningún sitio de la página, en un error ni en un registro.
2. Solo 402 y 429 pasan al modelo de pago, y la elección del modelo de pago dura una hora.
3. Las peticiones rechazan las redirecciones, porque una redirección llevaría la cabecera de la clave a otro host.
4. Los trozos son cortos, y el siguiente se pide mientras suena uno.
5. Un endpoint falso se acepta solo en `127.0.0.1` o `localhost`.

Si una comprobación falla, dile a Claude lo que ves: "una respuesta larga se lee con pausas largas entre frases".

### Cómo lo pidió el autor

Esta sí quedó registrada. `docs/project/PROJECT.md` cita la idea:

> "Voz de salida: lee en voz alta qué se va a aprobar y el resumen de cada reporte, con la decisión primero."

El mismo archivo muestra la decisión que cambió el motor. Una primera idea, ahora tachada, era "Voz de salida solo con Google (Gemini), para que todo suene parejo". Se reemplazó por:

> "Voz de salida con Fish Audio: el modelo gratis s3-pro-free primero y el de pago s3-pro como respaldo durante una hora; lee en fragmentos de hasta 300 caracteres (PR #13 y #14)."

El registro no da más razón que la entrada, así que la razón viene del commit.

Para la tarjeta de puesta al día, la entrada dice: "Informe al abrir la ventana ("mientras no estabas…"): qué sesiones terminaron, cuáles esperan una decisión, qué PR tienen la CI fallando o esperan revisión, y en qué van los límites. Armado con plantillas sobre datos del hub y de gh, sin modelo; se lee en voz alta con la decisión primero."

#### Reconstrucción a partir del historial de commits

El resumen de Haiku no tiene una petición registrada. Del `git log` de narsil-mastermind:

- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback" (leer en voz alta con Fish Audio, modelo gratuito primero y el de pago como respaldo). Su mensaje: "Gemini TTS ran out of its free daily quota." (Gemini TTS agotó su cuota diaria gratuita.)
- `2ff5ba3` (2026-12-04) "fix(app): read in pieces of 300 characters and wait up to a minute for Fish Audio" (leer en trozos de 300 caracteres y esperar hasta un minuto a Fish Audio).
- `6e73de5` "fix(voice): read a Haiku summary of each answer and never a rebuilt chat" (leer un resumen de Haiku de cada respuesta y nunca un chat reconstruido). Su mensaje dice que un chat reconstruido recibía horas nuevas en el hub, así que la ventana volvía a leer respuestas antiguas.
- `0f0045b` "fix(app): keep the Fish Audio key out of the terminal's shell" (mantener la clave de Fish Audio fuera del shell de la terminal).

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Los dos modelos en `app/voice/speech.cjs`:

```js
const FREE_MODEL = 's3-pro-free'
const PAID_MODEL = 's3-pro'
// Refusals of the free model that the paid one may not have: fair use spent (429) or no credit for it (402).
const FREE_REFUSALS = new Set([402, 429])
const PAID_RETRY_MS = 60 * 60 * 1000
```

La petición, con su regla de redirecciones:

```js
response = await fetch(endpoint, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
  body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
  // Never follow a redirect: the key's header would go with it.
  redirect: 'error',
  signal: controller.signal,
})
```

Lo que se le dice a Haiku, en `hooks/speak.ts`:

```ts
const SYSTEM = [
  "You turn a coding assistant's answer into what a voice reads aloud to its user.",
  'Reply with one to three short sentences in the language of the answer: what was done or found, and any question',
  'the answer asks the user, kept as a question.',
  'No headings, lists, Markdown, code, file paths, file names, links or identifiers: say what they are about instead.',
  'Reply NONE when there is nothing worth saying.',
].join(' ')
```

## Errores comunes y cómo probarlo

- **Leer la respuesta entera.** Los títulos, rutas y listas son ruido en una voz. Resume, y salta el código.
- **Trozos demasiado largos.** Un trozo largo vuelve lento al modelo gratuito, y la ventana lo descarta. Mantenlos cortos.
- **Seguir una redirección con la cabecera de la clave.** Filtra la clave a otro host. Rechaza las redirecciones.
- **Leer noticias viejas.** Un chat que el hub reconstruye recibe horas nuevas. Marca las entradas reconstruidas y nunca las leas.
- **Dejar que la voz abra el micrófono.** Ignora la palabra de activación mientras lees, y un momento después.
- **No decir qué modelo lee.** El de pago cuesta dinero. La nota bajo el chat dice cuándo empieza.
- **Enviar texto que no querías enviar.** Lo que lee la ventana sale de tu ordenador como texto. Un altavoz silenciado no envía nada.

Para probarlo, `node --test --test-timeout=8000 app/test/*.test.mjs` en narsil-mastermind. En `speech.test.mjs`, "when the free model refuses (429 or 402), the paid one reads it, and keeps reading for a while before the free one is tried again" (cuando el modelo gratuito rechaza (429 o 402), lo lee el de pago, y sigue leyendo un tiempo antes de volver a probar el gratuito) cubre el respaldo, y "at most two pieces are fetched at once" (como mucho se piden dos trozos a la vez) la cola. En `speech-page.test.mjs`, "a report is read as who and how it is, then the decision, then the summary" (un informe se lee como quién es y cómo está, luego la decisión, luego el resumen) cubre el orden, y "the reader never reads entries a session rebuilt, which are already old" (el lector nunca lee entradas que una sesión reconstruyó, que ya son antiguas) las noticias viejas. `briefing.test.mjs` cubre la tarjeta de puesta al día.

## Para ir más lejos

- Prueba tu propio id de voz en `fish-voice.txt` y escucha un informe con ella.
- Silencia el altavoz y mira qué sigue mostrando la ventana bajo el chat.
- Lee [Aprobar con la voz](/es/mods/mastermind/approving-by-voice/) para saber qué lee la ventana antes de pedirte que confirmes.
- Lee [Plan y avisos](/es/mods/mastermind/plan-and-warnings/) para los avisos que lee.

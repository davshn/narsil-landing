---
title: Dictado
description: 'Cómo decir Narsil abre un dictado de Gemini Live que termina solo, cómo lo ayuda la lista de vocabulario y qué comandos hablados actúan sobre la ventana en vez de enviarse.'
route: mastermind
order: 9
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/vocabulary.cjs
  - repo: mastermind
    path: app/renderer/open.js
  - repo: mastermind
    path: app/renderer/schedule.js
  - repo: mastermind
    path: app/renderer/attach-voice.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Qué hace

Dices "Narsil" (la guía 8 cubre cómo se oye), o pulsas el botón del micrófono, y la ventana empieza a escuchar un mensaje. Hablas. Unos dos segundos después de que paras, el texto va a la sesión que muestra la ventana, como si lo hubieras escrito en la caja del chat. Nunca tocas el ratón.

Las palabras aparecen bajo el chat según llegan. Un dictado es un prompt, así que puedes decir "revisa el build" y verlo llegar a la sesión. Cuando la sesión lo toma, la ventana dice `Recibido, arranco.`. Si la sesión está ocupada, dice de inmediato `Se lo paso en cuanto termine el paso en curso.`, y el mensaje entra en el turno después de ese paso.

Algunas frases no son mensajes. "Ve a la conversación orquestadora" cambia la sesión mostrada. "Abre el PR 59" abre un pull request. La ventana reconoce unas pocas de estas y actúa en vez de enviarlas. La sección "Comandos de voz" de más abajo las lista.

El dictado necesita una clave de API de Gemini. La guía [Claves y privacidad](/es/mods/mastermind/keys-and-privacy/) cubre el permiso de la clave, dónde vive y cómo revocarla. Sin ella, "Narsil" dice que falta la clave y no se envía nada.

## Cómo funciona por dentro

### Un socket de Gemini Live por dictado

Cuando se abre un dictado, `app/voice/gemini.cjs` abre un WebSocket a Gemini Live y envía un `setup` con el modelo (`gemini-3.5-transcribe-live` por defecto), texto como única salida e `inputAudioTranscription`. La detección automática de actividad está desactivada: la ventana dice cuándo empieza tu voz (`activityStart`) y cuándo termina (`activityEnd`). Así el audio sale del ordenador solo entre la palabra de activación, o el botón, y el final del dictado.

El audio es el PCM de 16 kHz, 16 bits, mono del oído, enviado en base64. Mientras Gemini se abre, el oído guarda hasta unos 10 segundos de audio, para no perder las primeras palabras. La transcripción se reúne de `serverContent.inputTranscription`; la propia respuesta del modelo se ignora. El final se da con `turnComplete`, o 4 segundos después con las palabras hasta ese momento. Si la conexión se cae a mitad de un dictado, se conservan las palabras hasta ahí.

Dos campanas te dicen qué hace el micrófono: dos notas ascendentes al abrirse, dos descendentes al cerrarse, y dos graves cuando un dictado falla. Los primeros 0,3 segundos tras la campana de apertura se dejan fuera, para que la campana ni se envíe ni se tome por tu voz.

### El idioma

Dejado a adivinar, Gemini tomó frases cortas en español por hindi o coreano. Por eso el dictado pide el idioma del oído, y el español pasa a ser `es-419`, español latinoamericano, el español que lista Gemini. `MASTERMIND_DICTATION_LANG` fija otro (`en-US`), o `auto` para dejar que Gemini adivine.

### Cómo termina un dictado

`app/voice/controller.cjs` usa los latidos de 200 ms del oído como reloj:

| Situación                                           | Qué pasa                      |
| --------------------------------------------------- | ----------------------------- |
| Unos 2 s de silencio tras hablar                    | el dictado termina            |
| Las palabras hasta ahora cuelgan, y llega una pausa | espera 4 s en su lugar        |
| 10 s sin ninguna voz                                | se descarta, no se envía nada |
| Un minuto                                           | lo más que dura un dictado    |
| El botón del micrófono, pulsado otra vez            | lo termina de inmediato       |

Las palabras "cuelgan" cuando acaban en una palabra de enlace, un artículo, una preposición o una coma: `que`, `y`, `el`, `para`, una coma, dos puntos. Una pausa tras "Quiero que…" es que estás pensando, no el final. Un signo de fin de frase las termina.

Dentro de un dictado, "Confirmo" y "Narsil" son solo palabras de él. No se aprueba nada, y no se abre nada nuevo.

### El vocabulario

Cada dictado le da a Gemini una lista de palabras para escribir como se pretende (`customVocabulary`). `app/voice/vocabulary.cjs` la construye de tres fuentes, cada palabra una vez:

1. Una lista integrada: los nombres de Narsil (`Narsil`, `Mastermind`, `gentle-ai`, `Anduril`, `Confirmo`…) y palabras de software como se dicen en español (`mergear`, `commitear`, `pushear`, `deployar`, `pull request`, `rama`…).
2. El nombre de la carpeta de cada sesión abierta, para que los nombres de proyecto salgan bien.
3. Tus propias palabras, una palabra o frase por línea en `vocabulary.txt` en la carpeta del hub (`#` empieza un comentario).

Se lee en cada dictado, así que una palabra nueva no necesita reinicio. Gemini admite hasta 1.000 palabras y funciona mejor con unas 100, así que la lista integrada se queda por debajo.

### Comandos de voz

Un dictado que coincide con uno de estos patrones actúa en vez de enviarse. Cada patrón es estrecho a propósito: cuando no está claro, el texto va a la sesión como un mensaje normal.

- **Cambiar de sesión.** "Ve a la conversación orquestadora", "cambiar la conversación de Narsil Mastermind". La palabra `conversación` es obligatoria, así que un mensaje que empieza con "ve a" y contiene el nombre de una sesión se envía igualmente. El nombre se compara sin mayúsculas ni acentos con el título y la carpeta de la sesión. La ventana dice adónde fue (`Ahora veo pet.`) y lee la última respuesta de esa sesión. Un nombre que encaja con varias sesiones se lee numerado, y "la dos" elige una.
- **Abrir una conversación.** "Abre una conversación en anduril para arreglar el login" abre una conversación nueva e independiente en ese repositorio como borrador en la app de Claude, con un enlace `claude://code/new`. La ventana pregunta `¿La envío? Di «Confirmo», o envíala tú.`. Los repositorios son las carpetas con un `.git` en tu carpeta de proyectos. La app de Claude te pide permiso antes de abrir un borrador desde un enlace, siempre.
- **Abrir un pull request.** "Abre el PR 59" abre ese pull request en el navegador, cuando es uno de los pull requests abiertos que Plan lista para el repositorio de la conversación mostrada.
- **Programar una tarea en la nube.** "Programa una tarea en backendTemplate para revisar las dependencias cada lunes a las 9" abre una conversación cuyo primer mensaje le pide a Claude crear la tarea programada en la nube con `RemoteTrigger`. "Crea una tarea en anduril" a secas sigue siendo un mensaje, ya que es un pendiente de Anduril.
- **Adjuntar una captura de pantalla.** "Agrega un pantallazo de Chrome" toma una imagen de esa ventana y la adjunta a tu siguiente mensaje. Un simple "captura" cuenta solo después de "toma", "saca" o "haz".
- **Adjuntar un archivo.** "Adjunta el archivo informe que está en Descargas" encuentra el archivo por nombre en las carpetas nombradas y lo adjunta. Los archivos ocultos, los almacenes de claves y los archivos cuyo nombre diga key, token, password, credential o secret nunca se encuentran.

La guía [Chat y prompts](/es/mods/mastermind/chat-and-prompts/) cubre la caja del chat en la que acaban.

## Constrúyelo con Claude

Pídele a Claude el dictado como una pequeña máquina de estados. Lo que falla es cuándo termina, no cómo transcribe.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi app de Electron, añade un módulo de dictado `gemini.cjs` que abra un WebSocket a Gemini Live (`BidiGenerateContent`) con el modelo `gemini-3.5-transcribe-live`. Su `setup` pide salida de texto e `inputAudioTranscription` con `languageCodes` y `customVocabulary`, y desactiva la detección automática de actividad. Tras el setup, envía `activityStart`; envía el audio como base64 `audio/pcm;rate=16000`; al final envía `activityEnd` y espera `turnComplete` o 4 segundos. Reúne solo `serverContent.inputTranscription.text`. Lee la clave de `GEMINI_API_KEY`, y si no de `gemini-key.txt`, en cada dictado. Nunca pongas la clave en un mensaje de error. Luego un controlador que termine el dictado tras 2 segundos de silencio, 4 si las palabras hasta ahora acaban en una palabra de enlace o una coma, lo descarte tras 10 segundos sin voz, y lo limite a un minuto. Prueba con un servidor WebSocket falso en 127.0.0.1.

### Qué revisar en la respuesta de Claude

1. La detección de actividad está desactivada, y la ventana envía `activityStart` y `activityEnd` por sí misma.
2. El audio se envía solo mientras hay un dictado abierto, y las primeras palabras se conservan mientras el socket se abre.
3. La clave se lee en cada dictado y no aparece en ningún error, registro ni mensaje a la página.
4. La regla del silencio tiene dos duraciones, y una frase que acaba con una palabra colgante espera más.
5. Un endpoint falso se acepta solo en `127.0.0.1` o `localhost`. La clave real nunca debe poder enviarse a otro host.
6. El idioma está fijado. Sin él, las frases cortas salen en el idioma equivocado.

Si una comprobación falla, dile a Claude lo que ves: "dije una frase corta y se transcribió en coreano".

### Cómo lo pidió el autor

Esta sí quedó registrada. `docs/project/PROJECT.md` cita la idea que el autor mantuvo: "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

El registro de tareas `odd/tasks/voice-input.md` recoge la elección del autor sobre cómo termina un dictado, "Lo envía solo (Recomendado)", con su texto:

> "Al callarte ~1,5 s, el texto va como prompt a la sesión mostrada (por la cola del hub, como el cuadro del chat) y aparece en el chat. Sin tocar el mouse; si Gemini lo entiende mal, lo corriges con otro dictado."

Ese texto era una opción ofrecida al autor, y lo registrado es la elección. El código hoy espera unos 2 segundos (`silenceMs = 2_000`), y 4 cuando las palabras cuelgan; el README describe esos, no los 1,5 segundos de la opción.

`PROJECT.md` también registra dos seguimientos como hechos: "Fijar el español en el dictado de Gemini Live, para que las frases cortas no salgan en hindi o coreano.", y el vocabulario: "Vocabulario propio en el dictado (customVocabulary de Gemini Live): darle palabras como «Narsil», «Mastermind», «gentle-ai», «Anduril» o los nombres de los proyectos para que las transcriba bien."

#### Reconstrucción a partir del historial de commits

Los comandos de voz no tienen una petición registrada propia. Del `git log` de narsil-mastermind:

- `302afd2` (2026-12-04) "feat(app): change the session shown by voice" (cambiar la sesión mostrada por voz), luego `68403b5` "feat(app): require 'conversación' to change session by voice" (exigir 'conversación' para cambiar de sesión por voz), de modo que un mensaje que empieza con "ve a" se envía igualmente.
- `4808c9a` "feat(app): open a new conversation in a repository by voice" (abrir una conversación nueva en un repositorio por voz), y `dabff7a` (2026-12-09) "feat(app): send a new conversation's draft by voice" (enviar por voz el borrador de una conversación nueva).
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice" (listar en Plan los pull requests abiertos de un repositorio y abrirlos con un clic o por voz).
- `072d517` (2026-12-07) "feat(app): schedule a cloud task by voice" (programar una tarea en la nube por voz), y `28ce870` "feat: add a screenshot or a file to a message by voice" (añadir una captura o un archivo a un mensaje por voz).
- `5817fd6` (2026-12-05) "fix(voice): let a pause mid-sentence keep the dictation open" (dejar que una pausa a mitad de frase mantenga abierto el dictado), la regla de 4 segundos para las palabras que cuelgan.

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). El setup que recibe Gemini, en `app/voice/gemini.cjs`:

```js
send({
  setup: {
    model: `models/${model}`,
    generationConfig: { responseModalities: ['TEXT'] },
    inputAudioTranscription: {
      ...(languageCodes.length > 0 ? { languageCodes } : {}),
      ...(vocabulary.length > 0 ? { customVocabulary: vocabulary } : {}),
    },
    realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
  },
})
```

Lo que hace que las palabras cuelguen, en `app/voice/controller.cjs`:

```js
function looksUnfinished(text) {
  const trimmed = String(text ?? '').trim()
  if (trimmed === '') return false
  if (/[,:;…]$|\.\.\.$/.test(trimmed)) return true
  if (/[.!?]["»)\]]*$/.test(trimmed)) return false
  const word = trimmed
    .split(/\s+/)
    .at(-1)
    .toLowerCase()
    .replace(/[^\p{L}]/gu, '')
  return HANGING_WORDS.has(word)
}
```

## Errores comunes y cómo probarlo

- **Dejar que Gemini detecte la actividad.** Entonces decide él cuándo hablaste, y el audio fluiría mientras callas. La ventana dice cuándo empieza y termina la voz.
- **No fijar el idioma.** Las frases cortas salen en otro idioma.
- **Terminar en cada pausa.** "Quiero que…" no es un mensaje terminado. Mira cómo acaban las palabras.
- **Enviar texto que pretendía ser un comando.** Un mensaje que empieza con "ve a" sigue siendo un mensaje. Exige la palabra inequívoca, aquí `conversación`.
- **Una clave que puede llegar a otro host.** `MASTERMIND_GEMINI_ENDPOINT` se acepta solo para `ws://127.0.0.1` o `ws://localhost`, así que la clave va a Google o a ninguna parte.
- **Tratar el texto como seguro.** Lo que devuelve Gemini se muestra como texto y se envía como prompt. Nunca lo renderices como marcado.

Para probarlo, `node --test --test-timeout=8000 app/test/*.test.mjs` ejecuta las pruebas de la ventana. En `voice.test.mjs`, "about 2 s of silence after speaking ends the dictation and gives its text" (unos 2 s de silencio tras hablar terminan el dictado y entregan su texto) y "a pause where the words so far hang («Quiero que») waits 4 s before ending the dictation" (una pausa donde las palabras hasta ahora cuelgan («Quiero que») espera 4 s antes de terminar el dictado) cubren el final, y "a dictation is capped at a minute" (un dictado se limita a un minuto) el tope. `gemini.test.mjs` tiene "opens Gemini Live with the key, asks for the transcription only, and starts the activity once set up" (abre Gemini Live con la clave, pide solo la transcripción, e inicia la actividad una vez configurado) y "dictations go to Google, or to a stand-in on this computer, never elsewhere" (los dictados van a Google, o a un sustituto en este ordenador, nunca a otro sitio). `vocabulary.test.mjs` comprueba "never more words than Gemini takes" (nunca más palabras de las que Gemini admite).

## Para ir más lejos

- Añade tus propias palabras a `vocabulary.txt`: los nombres de tus clientes, tus herramientas, el nombre de un colega.
- Di un dictado con una pausa larga en medio y mira qué regla lo termina.
- Lee [Aprobar con la voz](/es/mods/mastermind/approving-by-voice/), donde un dictado se convierte en la respuesta a una pregunta en vez de un mensaje.
- Lee [Lectura en voz alta](/es/mods/mastermind/reading-aloud/) para saber qué dice la ventana de vuelta.

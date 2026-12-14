---
title: El oído
description: 'Cómo la ventana de Narsil Mastermind escucha en tu propio ordenador con el reconocedor de voz de Windows solo dos palabras, Narsil y Confirmo, y cómo silenciarla.'
route: mastermind
order: 8
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/voice/listen.ps1
  - repo: mastermind
    path: app/voice/listener.cjs
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: app/voice/muted.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-input.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Qué hace

Mientras la ventana de Narsil Mastermind está abierta, escucha tu micrófono predeterminado. No transcribe lo que dices. Espera solo dos palabras:

- **"Narsil"** abre un dictado (la guía 9 lo cubre).
- **"Confirmo"** es la palabra de confirmación. La guía 11 cuenta cómo aprueba un permiso.

La escucha la hace el propio reconocedor de voz de Windows, en tu ordenador. No se envía nada a ningún sitio por estas dos palabras, y aprobar nunca depende de la nube. Funciona sea cual sea la ventana que tengas delante, así que Claude no necesita tener el foco.

Al reconocedor se le da una lista cerrada: las dos palabras más un conjunto de palabras españolas de todos los días (`bueno`, `vale`, `claro`, `gracias`, `hola`…) que no tienen otro trabajo que dar a la charla corriente un lugar donde caer. Un reconocedor de listas ajusta cada frase al elemento más cercano que conoce, así que sin esos señuelos una frase perdida se oiría muchas veces como "Narsil". Escucha en español cuando Windows tiene instalado el reconocimiento de voz en español.

Junto al botón del micrófono hay un micrófono tachado. Al pulsarlo se cierra el propio micrófono: un dictado en curso se descarta, y no se oye nada (ni "Narsil" ni "Confirmo") hasta que lo vuelvas a pulsar. El botón dice entonces `Micrófono silenciado`. La elección se conserva entre reinicios.

## Cómo funciona por dentro

### Un proceso de PowerShell aparte

El proceso principal de la ventana lanza `app/voice/listen.ps1` oculto y habla con él con líneas de JSON. El script avisa `ready`, luego eventos `heard` con la palabra, lo seguro que está el reconocedor y el texto en bruto; también manda un latido `voice` cada 200 ms que dice si el micrófono está captando sonido. La ventana le manda órdenes por su entrada: `stream on`, `stream off` y `quit`.

El script usa la API `Windows.Media.SpeechRecognition` con restricciones de lista. Lee el micrófono por el `winmm` de Windows a 16 kHz, 16 bits, mono, que es también el formato de audio que admite Gemini para un dictado. Ese audio se queda en el ordenador hasta que empieza un dictado.

`app/voice/listener.cjs` lo supervisa: una línea mal formada se descarta, un script que muere se vuelve a lanzar, y tras cinco fallos seguidos sin `ready` se rinde. Si Windows no tiene ningún idioma de voz instalado (código de salida 3), lo dice una vez y no vuelve a intentarlo.

### Tres palabras para "Narsil", una para "Confirmo"

El reconocedor devuelve cada palabra tal como se le dio. La lista tiene tres grafías de la palabra de activación y las trata todas como ella:

| Lista   | Palabras                                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| wake    | `Narsil`, `Nar sil`, `Narcil`                                                                                                       |
| confirm | `Confirmo`                                                                                                                          |
| other   | los señuelos, como `si`, `no`, `bueno`, y unos pocos cercanos a "Confirmo" (`informo`, `conforme`, `confio`, `con firma`, `comino`) |

Una palabra oída en la tercera lista se descarta. Los señuelos cercanos a "Confirmo" están para que "informo" o "conforme" no se conviertan en una aprobación.

### Qué cuenta como dicho a propósito

Reconocer la palabra no basta. El controlador (`app/voice/controller.cjs`) mira además la forma del sonido que la rodea, a partir de los latidos de 200 ms. Una palabra dicha a propósito es una ráfaga corta de voz tras un silencio. La charla de un vídeo o de gente cercana es más larga o continua.

|                           | "Confirmo"                  | "Narsil"                          |
| ------------------------- | --------------------------- | --------------------------------- |
| Ráfaga más larga          | 2 s                         | 3 s                               |
| Silencio antes            | al menos 0,6 s              | al menos 0,6 s                    |
| Oída dentro de            | 2,5 s de su final           | 3 s de su final                   |
| Seguridad del reconocedor | Alta o Media (para aprobar) | Alta, Media o Baja (no Rechazada) |

"Narsil" es más laxa porque solo abre un dictado, y costaba decirla bien. "Confirmo" aprueba cosas, así que sigue estricta. La guía 11 cubre el único límite que ninguna regla arregla: la ventana no distingue tu voz de la de otra persona.

### La ventana no se oye a sí misma

El micrófono también capta la propia voz de la ventana por los altavoces. Mientras la ventana lee en voz alta (guía 10), y durante 3 segundos después, que es el retraso del reconocedor, "Narsil" no abre ningún dictado. El botón del micrófono sí. Una lectura nunca dice "Confirmo": una pregunta que contiene la palabra se deja a su tarjeta.

### Silenciar

`app/voice/muted.cjs` guarda el silencio en la carpeta propia de la app, en `microphone.json`. Todo lo que no se pueda leer cuenta como no silenciado, pero una ventana que se abre silenciada no arranca el oído en absoluto. Mientras está silenciado, una pregunta se lee con dónde responderla, `El micrófono está silenciado: apruébalo en su tarjeta.`, y se deja a su tarjeta. El botón del altavoz es un silencio aparte para lo que la ventana lee en voz alta.

### Sin reconocedor

Fuera de Windows, o sin un idioma de reconocimiento de voz instalado (Configuración, Hora e idioma, Voz), el botón dice por qué y se queda apagado. Si pones en `MASTERMIND_VOICE_LANG` un idioma que Windows no tiene, el oído se queda apagado y lo dice. Nunca recurre a otro idioma.

### De dónde salió el oído

El oyente es `app/voice/listen.ps1`. Tiene una restricción de lista y un lector de micrófono, con dos listas (la palabra de activación y la de confirmación), sin comprobar qué ventana está delante y sin pulsar teclas.

## Constrúyelo con Claude

Pídele a Claude la versión más pequeña de este oído: un reconocedor en tu máquina que informe de dos palabras, y nada más. La única idea que debe acertar es la lista cerrada con señuelos. Un reconocedor al que solo se le dan dos palabras las oirá en todo.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi app de Electron para Windows, añade un oído: un script de PowerShell `listen.ps1` que use `Windows.Media.SpeechRecognition` con tres listas `SpeechRecognitionListConstraint`, etiquetadas `wake` (Narsil, Nar sil, Narcil), `confirm` (Confirmo) y `other` (unas cuarenta palabras españolas de todos los días, más unas pocas que suenen como Confirmo). Elige un idioma de reconocimiento español si Windows tiene uno, y sale con el código 3 si no tiene ningún idioma. Imprime un objeto JSON por línea en stdout: `ready`, `heard` con `word` (`wake`, `confirm`) y `confidence`, y nada para la lista `other`. Un módulo de Node lo lanza oculto, analiza las líneas, descarta las mal formadas, lo reinicia tras un fallo y se rinde tras cinco fallos seguidos. Prueba la parte de Node con un script falso que imprima líneas.

### Qué revisar en la respuesta de Claude

1. Hay tres listas, no dos. Los señuelos son la tercera, y lo que oye se tira.
2. El script sale cuando no tiene idioma de reconocimiento, y la parte de Node no lo reintenta.
3. La parte de Node descarta una línea que no es JSON válido, y una línea partida en dos trozos llega entera.
4. Nada en el script envía audio a ningún sitio. El reconocedor corre en la máquina.
5. `quit` detiene el proceso, y un proceso que lo ignora se mata tras una espera corta.

Si una comprobación falla, dile a Claude lo que ves: "la charla corriente se oye como Narsil, no hay lista de palabras señuelo".

### Cómo lo pidió el autor

Esta sí quedó registrada. Su plan, en `docs/project/PROJECT.md`, enumera la idea que el autor mantuvo:

> "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

El mismo archivo registra la restricción "Ignora el audio de fondo." y, más tarde, una corrección cuando un vídeo despertó el oído:

> "«Narsil» solo como palabra aislada, igual que «Confirmo», para que el audio de fondo no abra dictados."

El registro de tareas `odd/tasks/voice-input.md` recoge la elección del autor entre opciones como "Narsil / Confirmo (Recomendado)" (L3). El texto de la opción decía: "Activación «Narsil», ya afinada en narsil-pet con sus palabras señuelo; confirmación «Confirmo», distinta y poco común en una charla." Ese texto se escribió como una de las opciones ofrecidas, así que lo registrado es la elección, no una frase del propio autor.

#### Reconstrucción a partir del historial de commits

Del `git log` de narsil-mastermind:

- `c5e2358` (2026-12-04) "fix(app): open a dictation only on Narsil said on its own" (abrir un dictado solo con Narsil dicho aislado). Su mensaje: la charla de un vídeo o de gente cercana despertaba el oído con "Narsil".
- `8c19eb9` (2026-12-04) "fix(voice): loosen the Narsil wake word, keep Confirmo strict" (relajar la palabra de activación Narsil, mantener Confirmo estricta). La ráfaga de la palabra de activación se alargó y se bajó su umbral de seguridad.
- `4e1c445` (2026-12-09) "feat(app): mute the microphone from the window" (silenciar el micrófono desde la ventana). Su mensaje: la elección se conserva entre reinicios, así que una ventana que se abre silenciada nunca abre el micrófono.

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Las tres listas de `app/voice/listen.ps1`:

```powershell
$WakeWords = @('Narsil', 'Nar sil', 'Narcil')
$ConfirmWords = @('Confirmo')
$DecoyWords = @(
  'si', 'no', 'bueno', 'entonces', 'pero', 'ahora', 'vale', 'listo', 'claro',
  ...
  'siempre', 'informo', 'conforme', 'confio', 'con firma', 'comino'
)
```

Las palabras dichas a propósito, en `app/voice/controller.cjs`:

```js
const CONFIRM_WORD = { wordMaxMs: 2_000, silenceBeforeMs: 600, heardWithinMs: 2_500 }
const WAKE_WORD = { wordMaxMs: 3_000, silenceBeforeMs: 600, heardWithinMs: 3_000 }
const WAKE_CONFIDENCES = new Set(['High', 'Medium', 'Low'])
const TICK_MS = 200
```

El silencio, en `app/voice/muted.cjs`:

```js
function readMuted(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, FILE), 'utf8'))?.muted === true
  } catch {
    return false
  }
}
```

## Errores comunes y cómo probarlo

Vienen del código, de sus pruebas y de su registro de tareas:

- **Solo dos listas.** Sin señuelos el reconocedor ajusta la charla corriente a "Narsil". Dale otro sitio donde caer.
- **Fiarse de la palabra sola.** Una palabra oída en un vídeo sigue siendo una palabra. Mira la ráfaga y el silencio anterior.
- **El oído oyendo a la ventana.** Una lectura que dice la palabra de activación, o una sesión cuyo nombre contiene "Narsil", podría abrir su propio dictado. La ventana ignora la palabra mientras lee.
- **Recurrir a otro idioma.** Un idioma que Windows no tiene debe dejar el oído apagado, no convertirse en inglés mientras la pantalla dice que está listo.
- **Un silencio que se olvida.** Guárdalo en disco y léelo antes de arrancar el oído.
- **No probar con un micrófono real.** El registro de tareas lo dice claro: el oyente se ejecutó contra el reconocedor de Windows y las palabras no se le dijeron en voz alta. Los señuelos y los umbrales de ráfaga se afinan con el uso, no los demuestra una prueba.

Para probar, `node --test --test-timeout=8000 app/test/*.test.mjs` en narsil-mastermind ejecuta las pruebas de la ventana. En `listener.test.mjs`, "a line split across chunks arrives whole, and malformed lines are dropped" (una línea partida en trozos llega entera, y las mal formadas se descartan) y "an ear that keeps failing before it is ready gives up" (un oído que sigue fallando antes de estar listo se rinde) cubren al supervisor. "a MASTERMIND_VOICE_LANG that is not installed: says so once and does not fall back to another" (un MASTERMIND_VOICE_LANG que no está instalado: lo dice una vez y no recurre a otro) cubre el idioma. `muted.test.mjs` cubre "the mute is kept and read back; none kept reads as not muted" (el silencio se guarda y se vuelve a leer; si no hay ninguno guardado se lee como no silenciado).

## Para ir más lejos

- Añade una palabra tuya a la lista de activación y mira qué hacen los señuelos con ella.
- Prueba el oído con un vídeo sonando y compara con qué frecuencia "Narsil" abre un dictado con la regla de la ráfaga y sin ella.
- Lee [Dictado](/es/mods/mastermind/dictation/) para saber qué pasa después de "Narsil", y [Aprobar con la voz](/es/mods/mastermind/approving-by-voice/) para saber qué puede hacer "Confirmo".
- La guía [Claves y privacidad](/es/mods/mastermind/keys-and-privacy/) dice qué sale de tu ordenador y cuándo.

---
title: Aprobar con la voz
description: 'Cómo la ventana de Narsil Mastermind lee en voz alta un permiso o una pregunta y espera Confirmo, y las reglas que impiden que el audio de fondo y su propia voz aprueben nada.'
route: mastermind
order: 11
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/renderer/approve.js
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/voice/controller.cjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/voice-approval.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## Qué hace

Cuando una sesión necesita tu respuesta, la ventana la lee en voz alta y espera una palabra. Un permiso:

```text
e2e pide permiso para Bash: npm test. ¿Lo apruebas?
```

Dices "Confirmo" y queda aprobado. La tarjeta muestra lo que hace la voz: leyendo, esperando "Confirmo", o esperando tu respuesta dictada. El nombre de la sesión y el comando de arriba son inventados.

Una pregunta de Claude se lee con sus opciones numeradas: "Uno: …. Dos: …. Dicta tu respuesta." El micrófono se abre solo cuando la pregunta se ha leído entera. Dices el número de la opción ("la dos", "segunda"), su etiqueta, o algo distinto, que pasa a ser la respuesta escrita. La ventana te la repite, `Respondo: …. ¿Lo envío?`, y "Confirmo" la envía.

No se ofrece denegar por voz. El silencio deja que se agoten los 30 segundos de un permiso, y aparece el aviso propio de Claude Code. La tarjeta tiene el botón de denegar.

Este es el único lugar donde la voz puede actuar sin un clic, así que la mayor parte de la guía trata de lo que le impide actuar mal. La regla principal: lo que no se lee no se aprueba por voz.

## Cómo funciona por dentro

### Una pregunta pendiente a la vez

La ventana busca preguntas pendientes cuatro veces por segundo, así que una se lee en cuanto llega. Las lee de una en una, la más antigua primero, de cualquier sesión. Un "Confirmo" aprueba solo la pregunta recién leída. `app/renderer/approve.js` es el aprobador: una pequeña máquina de estados sobre las preguntas pendientes, las palabras que oye el oído y los dictados.

### Cuándo cuenta "Confirmo"

Cuenta solo cuando se cumple todo esto:

1. La pregunta se **leyó entera**, y su lectura **terminó hace al menos 1 segundo** (`CONFIRM_GRACE_MS`). Así, la propia voz de la ventana por los altavoces, o su eco, no aprueba nada.
2. La pregunta **sigue esperando**. Pasados los 30 segundos, o tras un clic en la tarjeta, un "Confirmo" es fondo.
3. El reconocedor está **seguro de la palabra**: confianza Alta o Media. Baja o Rechazada no aprueba nada.
4. Es una **palabra aislada**: una ráfaga de voz de como mucho 2 segundos, tras un silencio de al menos 0,6 segundos, oída dentro de 2,5 segundos (guía 8). Un "Confirmo" dentro de la charla de un vídeo o de gente cercana es fondo.

Cualquier otro "Confirmo" es audio de fondo y no aprueba nada. Además aprueba una sola cosa una sola vez: un segundo no hace nada.

### Lo que no se lee no se aprueba

Una pregunta se queda en su tarjeta, y la tarjeta dice por qué, cuando:

| Caso                                                                                 | La tarjeta dice                                                                              |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| El altavoz está silenciado, o Fish Audio falla o no tiene clave                      | `La voz está silenciada: respóndelo aquí.` y `No se pudo leer en voz alta: respóndelo aquí.` |
| El micrófono está silenciado                                                         | `El micrófono está silenciado: respóndelo aquí.`                                             |
| El detalle de un permiso supera los 400 caracteres                                   | `Es largo para leerlo: respóndelo aquí.`                                                     |
| Queda muy poco tiempo: menos de 8 s para un permiso, menos de 15 s para una pregunta | `Sin tiempo para leerlo: respóndelo aquí.`                                                   |
| La pregunta pendiente tiene varias preguntas                                         | `Por voz va una pregunta a la vez: respóndelas aquí.`                                        |
| La pregunta pendiente o la respuesta dictada contiene la palabra "Confirmo"          | `Lleva una palabra de voz: respóndelo aquí.`                                                 |
| El contenido de la pregunta cambió bajo el mismo id mientras se leía                 | `Cambió mientras se leía: respóndelo aquí.`                                                  |

Los dos últimos son guardas para el texto que controla la sesión. Una sesión podría poner "Confirmo" en un comando o en una pregunta, de modo que la ventana lo leyera en voz alta y luego tomara su propio eco por ti. Una pregunta que contiene la palabra se deja a su tarjeta, y el resto de la lectura espera mientras una pregunta espera "Confirmo" o su respuesta. El nombre de una sesión se lee entero, pero nunca como "Confirmo".

### Responder una pregunta

La respuesta dictada se empareja con una opción por número (`uno`, `la dos`, `segunda`, `3`, hasta diez) o por su etiqueta. Una etiqueta cuenta por sus palabras enteras: "push" no nombra "Pushear todo". Para una elección única, debe nombrarse exactamente una opción. Para una elección múltiple, cuenta cada opción nombrada. Cualquier otra cosa es la respuesta escrita, `Otra respuesta`. Un dictado nuevo antes de "Confirmo" reemplaza la respuesta.

Mientras una pregunta espera su respuesta hablada, un dictado va a ella en vez de a la sesión. Una respuesta dictada justo después de que la pregunta se cerró, hasta 20 segundos, no va a ninguna parte. La ventana dice `Esa pregunta ya se cerró: no envié tu respuesta.`

### El límite que la ventana dice en voz alta

Nada distingue tu voz de la de otra persona. Un "Confirmo" claro y aislado de un altavoz de la habitación sigue contando. El README lo dice. La sección siguiente cuenta cómo lo afrontó el autor.

## Constrúyelo con Claude

Pídele a Claude el aprobador, pero haz que parta de las reglas y pruébalas con fragmentos sueltos de voz. El código es corto. Las pruebas son el trabajo.

### Un prompt que puedes usar

El siguiente prompt se escribió para esta guía como sugerencia. No es el prompt del autor.

> En mi app de Electron, añade `approve.js`, un módulo puro que reciba las preguntas pendientes (`{ id, sessionId, kind, tool, summary, questions, openedAt }`), los eventos `confirm` del oído con un `confidence` y una marca `isolated`, y los dictados. Lee una pregunta a la vez, la más antigua primero, con una función `speak(text)` que resuelve cómo terminó la lectura (`done`, `failed`, `stopped` o `muted`). Un "Confirmo" aprueba solo la pregunta recién leída, solo si la lectura terminó `done` hace al menos 1 segundo, la pregunta sigue esperando, la confianza es High o Medium e `isolated` es true. Deja a la tarjeta una pregunta cuyo detalle supere los 400 caracteres, que tenga varias preguntas, con menos de 8 segundos restantes (15 para una pregunta), o cuyo texto contenga la palabra "confirm". Para una pregunta, empareja el dictado por palabras numéricas hasta diez o por etiqueta de palabras enteras, léele la respuesta de vuelta y envíala con "Confirmo". Pruébalo con fragmentos: "Confirmo" mientras lee, 0,5 segundos después, con confianza Low, sin pregunta, tras terminar la pregunta, dos veces.

### Qué revisar en la respuesta de Claude

1. Cada caso de la última frase del prompt **no aprueba nada**. Cada uno tiene su propia prueba.
2. Una lectura que contiene "Confirmo" nunca se lee, y la pregunta se deja a su tarjeta.
3. Que `speak` devuelva cualquier cosa distinta de `done` deja la pregunta a su tarjeta.
4. Una etiqueta se empareja por palabras enteras.
5. La guarda está en el módulo que aprueba, no solo en la página que dibuja la tarjeta.

Si una comprobación falla, dile a Claude lo que ves: "un Confirmo dicho menos de un segundo después de la lectura aprobó el permiso".

### Cómo lo pidió el autor

Esta sí quedó registrada. `odd/tasks/voice-approval.md` cita el paso del plan, S1, en español:

> "9. Aprobación por voz completa: la app lee en voz alta qué se aprueba, espera la palabra de confirmación e ignora el audio de fondo; se prueba con fragmentos sueltos."

S2 cita las restricciones, de `PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." e "Ignora el audio de fondo."

S3 registra la elección del autor, "Permisos y preguntas", con los textos de las dos opciones:

> "La ventana lee cada permiso pendiente (qué sesión, qué herramienta y qué hace) y «Confirmo» lo aprueba."

> "Además lee cada pregunta con sus opciones; respondes con «Narsil» y dictando la opción, la ventana repite la respuesta y «Confirmo» la envía. Va justo en 30 s (leer, dictar, repetir, confirmar) y usa más Gemini."

Los textos son opciones ofrecidas al autor; lo que se registra como del propio autor es la elección.

#### Registrado en el registro de tareas: dos fragmentos sueltos, y una decisión

La entrada de registro L3 (2026-12-04) recoge un fallo que dio forma a las reglas. Dos fragmentos sueltos de audio de fondo llegaron como mensajes del chat, y no se tomaron como instrucciones ni como respuestas. La entrada L9 recoge una revisión nativa que encontró un problema crítico en la guarda: "nothing tells the owner's voice from background speech" (nada distingue la voz del dueño del habla de fondo). Una corrección acotada añadió la regla de la ráfaga tras un silencio que describe la guía 8. El validador encontró que reducía el riesgo sin atenderlo, porque la identidad del hablante no se aborda. La entrada L10 recoge entonces la decisión del autor, textual:

> "Aceptar el riesgo"

La opción decía que se queda como está, "Confirmo" aislado, seguro y tras la lectura, y que el README ya dice que un "Confirmo" claro de otra persona cuenta. Por eso esta guía, y el README, también lo dicen.

#### Reconstrucción a partir del historial de commits

Del `git log` de narsil-mastermind:

- `e66deb7` "feat(app): approve permissions and answer questions by voice" (aprobar permisos y responder preguntas por voz), luego `75fe620` "feat(app): wire voice approval into the window and its cards" (conectar la aprobación por voz a la ventana y sus tarjetas).
- `2215822` "fix(app): keep the window's own voice from approving or waking" (impedir que la propia voz de la ventana apruebe o despierte), la corrección que vino del verificador independiente.
- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit" (dejar que las preguntas esperen una respuesta hablada sin límite de tiempo), para que una pregunta no se agote mientras piensas.
- `81ac242` "fix(app): read asks at once, name options up to ten, and leave asks to their cards while the microphone is muted" (leer las preguntas pendientes de inmediato, nombrar opciones hasta diez, y dejar las preguntas a sus tarjetas mientras el micrófono está silenciado).

## Código de referencia

Citado tal cual de [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Los números que la acotan, en `app/renderer/approve.js`:

```js
/** After a reading ends, a «Confirmo» this soon is its echo through the speakers, not you. */
export const CONFIRM_GRACE_MS = 1_000
/** The longest permission detail read aloud; a longer one is approved on its card. */
export const SUMMARY_MAX = 400
/** Least time left to read a permission and hear «Confirmo», and to read, dictate, read back and confirm. */
export const PERMISSION_MIN_MS = 8_000
export const QUESTION_MIN_MS = 15_000
/** How sure the recognizer must be of «Confirmo». */
const SURE = new Set(['High', 'Medium'])
```

La guarda contra una lectura que contiene la palabra:

```js
/** Whether text holds «Confirmo» in any form (Confirmó, confirmo). */
const hasConfirm = (text) => plain(String(text ?? '')).includes('confirm')
```

La lectura del permiso:

```js
return {
  text: summary
    ? `${name} pide permiso para ${tool}: ${sentence(summary)} ¿Lo apruebas?`
    : `${name} pide permiso para ${tool}. ¿Lo apruebas?`,
  isWhole: true,
}
```

## Errores comunes y cómo probarlo

- **Aprobar lo que no se leyó.** Si la lectura falló, estaba silenciada o se cortó, la persona no la oyó. Déjalo a la tarjeta.
- **Oír tu propia voz.** Un margen tras la lectura, y ningún "Confirmo" en lo que se lee.
- **Fiarse de texto que controla la sesión.** Un comando, la etiqueta de una pregunta o el nombre de una sesión pueden contener la palabra. Comprueba todo.
- **Contar cualquier "Confirmo".** Mira la confianza, que la pregunta siga esperando y la forma del sonido.
- **Quedarse con el id de la pregunta como única prueba.** Si su contenido cambia bajo el mismo id, deja de fiarte de ella.
- **Prometer lo que no puedes hacer.** La ventana no distingue tu voz de la de otro. Dilo.
- **Llamarlo verificado cuando solo se probó con falsos.** El registro de tareas dice que la confianza del reconocedor real y los umbrales de ráfaga no se comprobaron con habla real.

Para probarlo, `node --test --test-timeout=8000 app/test/approve.test.mjs` en narsil-mastermind. "loose fragments approve nothing: no ask, an ask that ended, an ask answered on its card" (los fragmentos sueltos no aprueban nada: ninguna pregunta, una pregunta que terminó, una pregunta respondida en su tarjeta) y "a Confirmo that was not a word on its own approves nothing" (un Confirmo que no era una palabra aislada no aprueba nada) son los fragmentos sueltos. "what is not read whole is not approved by voice: muted, failed, stopped, or too long" (lo que no se lee entero no se aprueba por voz: silenciado, fallido, detenido o demasiado largo) es la regla principal, y "a reading never says Confirmo: what holds it stays on its card; Narsil is said as it is" (una lectura nunca dice Confirmo: lo que lo contiene se queda en su tarjeta; Narsil se dice tal cual) el eco. "a question: read, answered by dictation, read back, and sent with Confirmo" (una pregunta: leída, respondida por dictado, releída y enviada con Confirmo) es el flujo completo de una pregunta.

## Para ir más lejos

- Añade una defensa que un vídeo no pueda superar. El registro de tareas lo deja abierto: la identidad del hablante, y umbrales comprobados con habla real.
- Deja que la ventana también deniegue por voz, y piensa por qué el autor lo dejó fuera.
- Lee [Permisos y preguntas](/es/mods/mastermind/permissions-and-questions/) para las tarjetas a las que responde esta voz, y [El oído](/es/mods/mastermind/the-ear/) para la forma de la palabra.
- Lee [Claves y privacidad](/es/mods/mastermind/keys-and-privacy/) para saber qué envía la lectura.

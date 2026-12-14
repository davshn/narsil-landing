---
title: Approving by voice
description: 'How the Narsil Mastermind window reads a permission or a question aloud and waits for Confirmo, and the rules that keep background audio and its own voice from approving anything.'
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

## What it does

When a session needs your answer, the window reads it aloud and waits for one word. A permission:

```text
e2e pide permiso para Bash: npm test. ¿Lo apruebas?
```

("e2e asks permission for Bash: npm test. Do you approve?") You say "Confirmo" and it is approved. The card shows what the voice is doing: reading, waiting for "Confirmo", or waiting for your dictated answer. The session name and command above are invented.

A question from Claude is read with its options numbered: "Uno: …. Dos: …. Dicta tu respuesta." ("One: …. Two: …. Dictate your answer.") The microphone opens by itself once the question is read whole. You say the option's number ("la dos", "segunda"), its label, or something else, which becomes the written answer. The window reads it back, `Respondo: …. ¿Lo envío?` ("I answer: …. Shall I send it?"), and "Confirmo" sends it.

Denying by voice is not offered. Silence lets the 30 seconds of a permission run out, and Claude Code's own prompt shows. The card has the deny button.

This is the one place where the voice can act without a click, so most of the guide is about what stops it from acting wrongly. The headline rule: what is not read is not approved by voice.

## How it works inside

### One ask at a time

The window looks for asks four times a second, so one is read as soon as it arrives. It reads them one at a time, oldest first, from any session. A "Confirmo" approves only the ask just read. `app/renderer/approve.js` is the approver: a small state machine over the asks, the words the ear hears, and the dictations.

### When "Confirmo" counts

It counts only when all of these hold:

1. The ask was **read whole**, and its reading **ended at least 1 second ago** (`CONFIRM_GRACE_MS`). The window's own voice through the speakers, or its echo, therefore approves nothing.
2. The ask **still waits**. After the 30 seconds, or after a click on the card, a "Confirmo" is background.
3. The recognizer is **sure of the word**: High or Medium confidence. Low or Rejected approves nothing.
4. It is a **word on its own**: a burst of voice of at most 2 seconds, after a silence of at least 0.6 seconds, heard within 2.5 seconds (guide 8). A "Confirmo" inside talk from a video or from people nearby is background.

Any other "Confirmo" is background audio and approves nothing. It also approves one thing only once: a second one does nothing.

### What is not read is not approved

An ask stays on its card, and the card says why, when:

| Case                                                                           | The card says                                                                                  |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| The speaker is muted, or Fish Audio fails or has no key                        | `La voz está silenciada: respóndelo aquí.` and `No se pudo leer en voz alta: respóndelo aquí.` |
| The microphone is muted                                                        | `El micrófono está silenciado: respóndelo aquí.`                                               |
| A permission's detail is over 400 characters                                   | `Es largo para leerlo: respóndelo aquí.`                                                       |
| Too little time is left: under 8 s for a permission, under 15 s for a question | `Sin tiempo para leerlo: respóndelo aquí.`                                                     |
| The ask has several questions                                                  | `Por voz va una pregunta a la vez: respóndelas aquí.`                                          |
| The ask or the dictated answer holds the word "Confirmo"                       | `Lleva una palabra de voz: respóndelo aquí.`                                                   |
| The ask's content changed under the same id while it was read                  | `Cambió mientras se leía: respóndelo aquí.`                                                    |

("Answer it here" ends each line.) The last two are guards for text the session controls. A session could put "Confirmo" in a command or a question, so that the window read it aloud and then took its own echo for you. An ask that holds the word is left to its card, and the rest of the reading waits while an ask waits for "Confirmo" or for its answer. A session's name is read whole, but never as "Confirmo".

### Answering a question

The dictated answer is matched to an option by number (`uno`, `la dos`, `segunda`, `3`, up to ten) or by its label. A label counts by its whole words: "push" does not name "Pushear todo". For a single choice, exactly one option must be named. For a multiple choice, every option named counts. Anything else is the written answer, `Otra respuesta`. A new dictation before "Confirmo" replaces the answer.

While a question waits for its spoken answer, a dictation goes to it instead of to the session. An answer dictated just after the question closed, up to 20 seconds, goes nowhere. The window says `Esa pregunta ya se cerró: no envié tu respuesta.` ("That question already closed: I did not send your answer.")

### The limit the window says out loud

Nothing tells your voice from another person's. A lone, clear "Confirmo" from a speaker in the room still counts. The README says so. The next section tells how the author met this.

## Build it with Claude

Ask Claude for the approver, but make it start from the rules and test them with loose fragments of speech. The code is short. The tests are the work.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app, add `approve.js`, a pure module that receives pending asks (`{ id, sessionId, kind, tool, summary, questions, openedAt }`), the ear's `confirm` events with a `confidence` and an `isolated` flag, and dictations. It reads one ask at a time, oldest first, with a `speak(text)` function that resolves how the reading ended (`done`, `failed`, `stopped` or `muted`). A "Confirmo" approves only the ask just read, only if the reading ended `done` at least 1 second ago, the ask still waits, the confidence is High or Medium, and `isolated` is true. It leaves to the card an ask whose detail is over 400 characters, that has several questions, with less than 8 seconds left (15 for a question), or whose text holds the word "confirm". For a question, match the dictation by number words up to ten or by whole-word label, read the answer back, and send it on "Confirmo". Test it with fragments: "Confirmo" while reading, 0.5 seconds after, with Low confidence, with no ask, after the ask ended, twice.

### What to check in Claude's answer

1. Every case in the prompt's last sentence approves **nothing**. Each has its own test.
2. A reading that holds "Confirmo" is never read, and the ask is left to its card.
3. `speak` returning anything but `done` leaves the ask to its card.
4. A label is matched by whole words.
5. The guard is in the module that approves, not only in the page that draws the card.

If a check fails, tell Claude what you see: "a Confirmo said under a second after the reading approved the permission".

### How the author asked for it

This one is recorded. `odd/tasks/voice-approval.md` quotes the plan step, S1, in Spanish:

> "9. Aprobación por voz completa: la app lee en voz alta qué se aprueba, espera la palabra de confirmación e ignora el audio de fondo; se prueba con fragmentos sueltos."

In English: step 9, full voice approval: the app reads aloud what is approved, waits for the confirmation word and ignores background audio; it is tested with loose fragments.

S2 quotes the constraints, from `PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." and "Ignora el audio de fondo." ("Approving by voice requires a different confirmation word and reading aloud what is approved." and "Ignore background audio.")

S3 records the author's choice, "Permisos y preguntas", with the two options' texts:

> "La ventana lee cada permiso pendiente (qué sesión, qué herramienta y qué hace) y «Confirmo» lo aprueba."

> "Además lee cada pregunta con sus opciones; respondes con «Narsil» y dictando la opción, la ventana repite la respuesta y «Confirmo» la envía. Va justo en 30 s (leer, dictar, repetir, confirmar) y usa más Gemini."

In English: the window reads each pending permission (which session, which tool and what it does) and "Confirmo" approves it. It also reads each question with its options; you reply with "Narsil" and by dictating the option, the window repeats the answer and "Confirmo" sends it. It is tight at 30 s (read, dictate, repeat, confirm) and uses more Gemini. The texts are options offered to the author; what is recorded as the author's own is the choice.

#### Recorded in the task log: two stray fragments, and a decision

Log entry L3 (2026-12-04) records a failure that shaped the rules. Two loose fragments of background audio arrived as chat messages, and were not taken as instructions or answers. Entry L9 records a native review that found a critical problem in the guard: "nothing tells the owner's voice from background speech". A bounded correction added the burst-after-silence rule that guide 8 describes. The validator found it narrowed the risk without meeting it, because speaker identity is not addressed. Entry L10 then records the author's decision, verbatim:

> "Aceptar el riesgo"

In English: "Accept the risk." The option read that it stays as it is, "Confirmo" on its own, sure and after the reading, and that the README already says a clear "Confirmo" from another person counts. That is why this guide, and the README, say it too.

#### Reconstruction from the commit history

From `git log` in narsil-mastermind:

- `e66deb7` "feat(app): approve permissions and answer questions by voice", then `75fe620` "feat(app): wire voice approval into the window and its cards".
- `2215822` "fix(app): keep the window's own voice from approving or waking", the correction that came from the independent verifier.
- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit", so a question does not run out while you think.
- `81ac242` "fix(app): read asks at once, name options up to ten, and leave asks to their cards while the microphone is muted".

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). The numbers that bound it, in `app/renderer/approve.js`:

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

The guard against a reading that holds the word:

```js
/** Whether text holds «Confirmo» in any form (Confirmó, confirmo). */
const hasConfirm = (text) => plain(String(text ?? '')).includes('confirm')
```

The permission's reading:

```js
return {
  text: summary
    ? `${name} pide permiso para ${tool}: ${sentence(summary)} ¿Lo apruebas?`
    : `${name} pide permiso para ${tool}. ¿Lo apruebas?`,
  isWhole: true,
}
```

## Common mistakes and how to test it

- **Approving what was not read.** If the reading failed, was muted or was cut, the person did not hear it. Leave it to the card.
- **Hearing your own voice.** A grace period after the reading, and no "Confirmo" in what is read.
- **Trusting text the session controls.** A command, a question's label or a session name can hold the word. Check all of it.
- **Counting any "Confirmo".** Look at confidence, the ask still waiting, and the shape of the sound.
- **Keeping the ask's id as the only proof.** If its content changes under the same id, stop trusting it.
- **Promising what you cannot do.** The window cannot tell your voice from another's. Say so.
- **Calling it verified when it was only tested with fakes.** The task log says the real recognizer's confidence and the burst thresholds were not checked against real speech.

To test, `node --test --test-timeout=8000 app/test/approve.test.mjs` in narsil-mastermind. "loose fragments approve nothing: no ask, an ask that ended, an ask answered on its card" and "a Confirmo that was not a word on its own approves nothing" are the loose fragments. "what is not read whole is not approved by voice: muted, failed, stopped, or too long" is the headline rule, and "a reading never says Confirmo: what holds it stays on its card; Narsil is said as it is" the echo. "a question: read, answered by dictation, read back, and sent with Confirmo" is the whole question flow.

## Going further

- Add a defence that a video cannot meet. The task log leaves it open: speaker identity, and thresholds checked against real speech.
- Let the window deny by voice too, and think about why the author left it out.
- Read [Permissions and questions](/en/mods/mastermind/permissions-and-questions/) for the cards this voice answers, and [The ear](/en/mods/mastermind/the-ear/) for the word's shape.
- Read [Keys and privacy](/en/mods/mastermind/keys-and-privacy/) for what the reading sends out.

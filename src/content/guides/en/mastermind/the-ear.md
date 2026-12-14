---
title: The ear
description: "How the Narsil Mastermind window listens on your own computer with Windows' speech recognizer for two words only, Narsil and Confirmo, and how to mute it."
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

## What it does

While the Narsil Mastermind window is open, it listens to your default microphone. It does not transcribe what you say. It waits for two words only:

- **"Narsil"** opens a dictation (guide 9 covers it).
- **"Confirmo"** ("I confirm") is the confirmation word. Guide 11 covers how it approves a permission.

The listening is done by Windows' own speech recognizer, on your computer. Nothing is sent anywhere for these two words, and approving never depends on the cloud. It works whichever window is in front, so you do not need Claude to have the focus.

The recognizer is given a closed list: the two words plus a set of everyday Spanish words (`bueno`, `vale`, `claro`, `gracias`, `hola`…) that have no other job than to give ordinary talk somewhere else to land. A list recognizer fits every phrase to the nearest item it knows, so without those decoys a stray sentence would often be heard as "Narsil". It listens in Spanish when Windows has Spanish speech recognition installed.

Beside the microphone button there is a crossed-out microphone. Pressing it closes the microphone itself: a dictation going on is dropped, and nothing is heard (no "Narsil", no "Confirmo") until you press it again. The button then reads `Micrófono silenciado` ("Microphone muted"). The choice is kept across restarts.

## How it works inside

### A separate PowerShell process

The window's main process starts `app/voice/listen.ps1` hidden and talks to it with lines of JSON. The script reports `ready`, then `heard` events with the word, how sure the recognizer is, and the raw text; it also sends a `voice` tick every 200 ms saying whether the microphone is picking up sound. The window sends it commands on its input: `stream on`, `stream off` and `quit`.

The script uses the `Windows.Media.SpeechRecognition` API with list constraints. It reads the microphone through Windows' `winmm` at 16 kHz, 16-bit mono, which is also the audio format Gemini takes for a dictation. That audio stays on the computer until a dictation starts.

`app/voice/listener.cjs` supervises it: a malformed line is dropped, a script that dies is started again, and after five failures in a row without `ready` it gives up. If Windows has no speech language installed (exit code 3), it says so once and does not try again.

### Three words for "Narsil", one for "Confirmo"

The recognizer writes each word back in the way it was given. The list holds three spellings of the wake word and treats them all as it:

| List    | Words                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| wake    | `Narsil`, `Nar sil`, `Narcil`                                                                                                   |
| confirm | `Confirmo`                                                                                                                      |
| other   | the decoys, such as `si`, `no`, `bueno`, and a few close to "Confirmo" (`informo`, `conforme`, `confio`, `con firma`, `comino`) |

A word heard in the third list is dropped. The decoys near "Confirmo" are there so that "informo" or "conforme" do not become an approval.

### What counts as said on purpose

Recognizing the word is not enough. The controller (`app/voice/controller.cjs`) also looks at the shape of the sound around it, from the 200 ms ticks. A word said on purpose is a short burst of voice after a silence. Talk from a video or from people nearby is longer or unbroken.

|                       | "Confirmo"                  | "Narsil"                           |
| --------------------- | --------------------------- | ---------------------------------- |
| Longest burst         | 2 s                         | 3 s                                |
| Silence before        | at least 0.6 s              | at least 0.6 s                     |
| Heard within          | 2.5 s of its end            | 3 s of its end                     |
| Recognizer sure of it | High or Medium (to approve) | High, Medium or Low (not Rejected) |

"Narsil" is looser because it only opens a dictation, and it was hard to say right. "Confirmo" approves things, so it stays strict. Guide 11 covers the one limit that no rule fixes: the window cannot tell your voice from another person's.

### The window does not hear itself

The microphone also picks up the window's own voice through the speakers. While the window reads aloud (guide 10), and for 3 seconds after, which is the recognizer's delay, "Narsil" opens no dictation. The microphone button still does. A reading never says "Confirmo": an ask that holds the word is left to its card.

### Muting

`app/voice/muted.cjs` keeps the mute in the app's own folder, in `microphone.json`. Anything unreadable counts as not muted, but a window that opens muted never starts the ear at all. While muted, an ask is read with where to answer it, `El micrófono está silenciado: apruébalo en su tarjeta.` ("The microphone is muted: approve it on its card."), and left to its card. The speaker button is a separate mute for what the window reads aloud.

### Without a recognizer

Outside Windows, or without a speech recognition language installed (Settings, Time & language, Speech), the button says why and stays off. If you set `MASTERMIND_VOICE_LANG` to a language Windows does not have, the ear stays off and says so. It never falls back to another language.

### Where the ear came from

The listener is `app/voice/listen.ps1`. It has a list constraint and a microphone reader, with two lists (the wake word and the confirmation word), no check of which window is in front and no keys pressed.

## Build it with Claude

Ask Claude for the smallest version of this ear: a recognizer on your machine that reports two words, and nothing else. The one idea it must get right is the closed list with decoys. A recognizer given only two words will hear them in everything.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app for Windows, add an ear: a PowerShell script `listen.ps1` that uses `Windows.Media.SpeechRecognition` with three `SpeechRecognitionListConstraint` lists, tagged `wake` (Narsil, Nar sil, Narcil), `confirm` (Confirmo) and `other` (about forty everyday Spanish words, plus a few that sound like Confirmo). It picks a Spanish recognition language if Windows has one, and exits with code 3 if it has no language. It prints one JSON object per line on stdout: `ready`, `heard` with `word` (`wake`, `confirm`) and `confidence`, and nothing for the `other` list. A Node module starts it hidden, parses the lines, drops malformed ones, restarts it after a failure, and gives up after five failures in a row. Test the Node side with a fake script that prints lines.

### What to check in Claude's answer

1. There are three lists, not two. The decoys are the third one, and what it hears is thrown away.
2. The script exits when it has no recognition language, and the Node side does not retry that.
3. The Node side drops a line that is not valid JSON, and a line split across two chunks arrives whole.
4. Nothing in the script sends audio anywhere. The recognizer runs on the machine.
5. `quit` stops the process, and a process that ignores it is killed after a short wait.

If a check fails, tell Claude what you see: "ordinary talk is heard as Narsil, there is no list of decoy words".

### How the author asked for it

This one is recorded. Its plan, in `docs/project/PROJECT.md`, lists the idea the author kept, in Spanish:

> "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo."

In English: hybrid transcription: Windows' local recognizer with a closed grammar for the wake word and the confirmation word (approving never depends on the cloud), and Gemini Live through its API only for long dictation.

The same file records the constraint "Ignora el audio de fondo." ("Ignore background audio.") and, later, a correction once a video woke the ear:

> "«Narsil» solo como palabra aislada, igual que «Confirmo», para que el audio de fondo no abra dictados."

In English: "Narsil" only as an isolated word, like "Confirmo", so background audio does not open dictations.

The task log `odd/tasks/voice-input.md` records the author's choice between options as "Narsil / Confirmo (Recomendado)" (L3). The option text read: "Activación «Narsil», ya afinada en narsil-pet con sus palabras señuelo; confirmación «Confirmo», distinta y poco común en una charla." In English: wake word "Narsil", already tuned in narsil-pet with its decoy words; confirmation "Confirmo", different and uncommon in a conversation. That text was written as one of the options offered, so it is the choice that is recorded, not the author's own sentence.

#### Reconstruction from the commit history

From `git log` in narsil-mastermind:

- `c5e2358` (2026-12-04) "fix(app): open a dictation only on Narsil said on its own". Its message: talk from a video or people nearby woke the ear on "Narsil".
- `8c19eb9` (2026-12-04) "fix(voice): loosen the Narsil wake word, keep Confirmo strict". The wake word's burst became longer and its confidence floor lower.
- `4e1c445` (2026-12-09) "feat(app): mute the microphone from the window". Its message: the choice is kept across restarts, so a window that opens muted never opens the microphone.

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). The three lists in `app/voice/listen.ps1`:

```powershell
$WakeWords = @('Narsil', 'Nar sil', 'Narcil')
$ConfirmWords = @('Confirmo')
$DecoyWords = @(
  'si', 'no', 'bueno', 'entonces', 'pero', 'ahora', 'vale', 'listo', 'claro',
  ...
  'siempre', 'informo', 'conforme', 'confio', 'con firma', 'comino'
)
```

The words said on purpose, in `app/voice/controller.cjs`:

```js
const CONFIRM_WORD = { wordMaxMs: 2_000, silenceBeforeMs: 600, heardWithinMs: 2_500 }
const WAKE_WORD = { wordMaxMs: 3_000, silenceBeforeMs: 600, heardWithinMs: 3_000 }
const WAKE_CONFIDENCES = new Set(['High', 'Medium', 'Low'])
const TICK_MS = 200
```

The mute, in `app/voice/muted.cjs`:

```js
function readMuted(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, FILE), 'utf8'))?.muted === true
  } catch {
    return false
  }
}
```

## Common mistakes and how to test it

These come from the code, its tests and its task log:

- **Two lists only.** Without decoys the recognizer fits ordinary talk to "Narsil". Give it somewhere else to land.
- **Trusting the word alone.** A word heard in a video is still a word. Look at the burst and the silence before it.
- **The ear hearing the window.** A reading that says the wake word, or a session whose name holds "Narsil", could open its own dictation. The window ignores the word while it reads.
- **Falling back to another language.** A language that Windows does not have must leave the ear off, not turn into English while the screen says ready.
- **A mute that is forgotten.** Keep it on disk and read it before starting the ear.
- **Not testing with a real microphone.** The task log says it plainly: the listener was run against Windows' recognizer and the words were not spoken to it. The decoys and the burst thresholds are tuned by use, not proven by a test.

To test, `node --test --test-timeout=8000 app/test/*.test.mjs` in narsil-mastermind runs the window's tests. In `listener.test.mjs`, "a line split across chunks arrives whole, and malformed lines are dropped" and "an ear that keeps failing before it is ready gives up" cover the supervisor. "a MASTERMIND_VOICE_LANG that is not installed: says so once and does not fall back to another" covers the language. `muted.test.mjs` covers "the mute is kept and read back; none kept reads as not muted".

## Going further

- Add a word of your own to the wake list and watch what the decoys do to it.
- Try the ear with a video playing, and compare how often "Narsil" opens a dictation with and without the burst rule.
- Read [Dictation](/en/mods/mastermind/dictation/) for what happens after "Narsil", and [Approving by voice](/en/mods/mastermind/approving-by-voice/) for what "Confirmo" is allowed to do.
- Guide [Keys and privacy](/en/mods/mastermind/keys-and-privacy/) says what leaves your computer and when.

---
title: Dictation
description: 'How saying Narsil opens a Gemini Live dictation that ends on its own, how the vocabulary list helps it, and which spoken commands act on the window instead of being sent.'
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

## What it does

You say "Narsil" (guide 8 covers how it is heard), or press the microphone button, and the window starts listening for a message. You speak. About two seconds after you stop, the text goes to the session the window shows, as if you had typed it in the chat box. You never touch the mouse.

The words appear under the chat as they come. A dictation is a prompt, so you can say "revisa el build" ("check the build") and watch it arrive in the session. When the session takes it, the window says `Recibido, arranco.` ("Received, starting."). If the session is busy, it says `Se lo paso en cuanto termine el paso en curso.` ("I will pass it on as soon as the step in progress ends.") at once, and the message enters the turn after that step.

Some sentences are not messages. "Ve a la conversación orquestadora" ("go to the conversation orquestadora") changes the session shown. "Abre el PR 59" opens a pull request. The window recognizes a few of these and acts on them instead of sending them. The section "Voice commands" below lists them.

Dictation needs a Gemini API key. Guide [Keys and privacy](/en/mods/mastermind/keys-and-privacy/) covers the key's permission, where it lives and how to revoke it. Without it, "Narsil" says the key is missing and nothing is sent.

## How it works inside

### One Gemini Live socket per dictation

When a dictation opens, `app/voice/gemini.cjs` opens a WebSocket to Gemini Live and sends a `setup` with the model (`gemini-3.5-transcribe-live` by default), text as the only output, and `inputAudioTranscription`. Automatic activity detection is off: the window says when your speech starts (`activityStart`) and ends (`activityEnd`). So audio leaves the computer only between the wake word, or the button, and the end of the dictation.

The audio is the ear's 16 kHz, 16-bit mono PCM, sent as base64. While Gemini opens, the ear keeps up to about 10 seconds of audio, so the first words are not lost. The transcript is gathered from `serverContent.inputTranscription`; the model's own answer is ignored. The end settles on `turnComplete`, or 4 seconds later with the words so far. If the connection drops mid-dictation, the words so far are kept.

Two chimes tell you what the microphone is doing: two rising notes as it opens, two falling ones as it closes, and two low ones when a dictation fails. The first 0.3 seconds after the opening chime are left out, so the chime is neither sent nor taken for your voice.

### The language

Left to guess, Gemini took short Spanish phrases for Hindi or Korean. So the dictation asks for the ear's language, and Spanish becomes `es-419`, Latin American Spanish, the Spanish Gemini lists. `MASTERMIND_DICTATION_LANG` sets another (`en-US`), or `auto` to let Gemini guess.

### How a dictation ends

`app/voice/controller.cjs` uses the ear's 200 ms ticks as its clock:

| Situation                                | What happens                  |
| ---------------------------------------- | ----------------------------- |
| About 2 s of silence after speaking      | the dictation ends            |
| The words so far hang, and a pause comes | it waits 4 s instead          |
| 10 s with no speech at all               | dropped, nothing sent         |
| A minute                                 | the longest a dictation lasts |
| The microphone button, pressed again     | ends it at once               |

Words "hang" when they end in a joining word, an article, a preposition or a comma: `que`, `y`, `el`, `para`, a comma, a colon. A pause after "Quiero que…" ("I want…") is you thinking, not the end. A sentence mark ends them.

Inside a dictation, "Confirmo" and "Narsil" are just words of it. Nothing is approved, and nothing new opens.

### The vocabulary

Each dictation gives Gemini a list of words to write as they are meant (`customVocabulary`). `app/voice/vocabulary.cjs` builds it from three sources, each word once:

1. A built-in list: Narsil's names (`Narsil`, `Mastermind`, `gentle-ai`, `Anduril`, `Confirmo`…) and software words as they are said in Spanish (`mergear`, `commitear`, `pushear`, `deployar`, `pull request`, `rama`…).
2. The folder name of each open session, so project names come out right.
3. Your own words, one word or phrase a line in `vocabulary.txt` in the hub's folder (`#` starts a comment).

It is read on every dictation, so a new word needs no restart. Gemini takes up to 1,000 words and works best with about 100, so the built-in list stays under that.

### Voice commands

A dictation that matches one of these patterns acts instead of being sent. Each pattern is narrow on purpose: when it is not clear, the text goes to the session as an ordinary message.

- **Change session.** "Ve a la conversación orquestadora", "cambiar la conversación de Narsil Mastermind". The word `conversación` is required, so a message that starts with "ve a" and holds a session name is still sent. The name is matched without capitals or accents against the session's title and folder. The window says where it went (`Ahora veo pet.`) and reads that session's last answer. A name that fits several sessions is read numbered, and "la dos" picks one.
- **Open a conversation.** "Abre una conversación en anduril para arreglar el login" opens a new, independent conversation in that repository as a draft in the Claude app, through a `claude://code/new` link. The window asks `¿La envío? Di «Confirmo», o envíala tú.` ("Shall I send it? Say Confirmo, or send it yourself."). The repositories are the folders with a `.git` in your projects folder. The Claude app asks your permission before it opens a draft from a link, every time.
- **Open a pull request.** "Abre el PR 59" opens that pull request in the browser, when it is one of the open pull requests Plan lists for the shown conversation's repository.
- **Schedule a cloud task.** "Programa una tarea en backendTemplate para revisar las dependencias cada lunes a las 9" opens a conversation whose first message asks Claude to create the cloud scheduled task with `RemoteTrigger`. "Crea una tarea en anduril" alone stays a message, since it is an Anduril to-do.
- **Attach a screenshot.** "Agrega un pantallazo de Chrome" takes a picture of that window and attaches it to your next message. A bare "captura" counts only after "toma", "saca" or "haz".
- **Attach a file.** "Adjunta el archivo informe que está en Descargas" finds the file by name in the folders named and attaches it. Hidden files, key stores and files whose name says key, token, password, credential or secret are never found.

Guide [Chat and prompts](/en/mods/mastermind/chat-and-prompts/) covers the chat box these end up in.

## Build it with Claude

Ask Claude for the dictation as a small state machine. The part that goes wrong is when it ends, not how it transcribes.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app, add a dictation module `gemini.cjs` that opens a WebSocket to Gemini Live (`BidiGenerateContent`) with the model `gemini-3.5-transcribe-live`. Its `setup` asks for text output and `inputAudioTranscription` with `languageCodes` and `customVocabulary`, and turns automatic activity detection off. After the setup, send `activityStart`; send audio as base64 `audio/pcm;rate=16000`; at the end send `activityEnd` and wait for `turnComplete` or 4 seconds. Gather only `serverContent.inputTranscription.text`. Read the key from `GEMINI_API_KEY`, else from `gemini-key.txt`, on every dictation. Never put the key in an error message. Then a controller that ends the dictation after 2 seconds of silence, 4 if the words so far end in a joining word or a comma, drops it after 10 seconds of no speech, and caps it at a minute. Test with a fake WebSocket server on 127.0.0.1.

### What to check in Claude's answer

1. Activity detection is off, and the window sends `activityStart` and `activityEnd` itself.
2. Audio is sent only while a dictation is open, and the first words are kept while the socket opens.
3. The key is read on each dictation and appears in no error, log or message to the page.
4. The silence rule has two lengths, and a sentence that ends with a hanging word waits longer.
5. A fake endpoint is accepted only on `127.0.0.1` or `localhost`. The real key must never be sendable to another host.
6. The language is set. Without it, short phrases come out in the wrong language.

If a check fails, tell Claude what you see: "I said a short sentence and it was transcribed in Korean".

### How the author asked for it

This one is recorded. `docs/project/PROJECT.md` quotes the idea the author kept: "Transcripción híbrida: reconocedor local de Windows con gramática cerrada para la palabra de activación y la de confirmación (aprobar nunca depende de la nube), y Gemini Live por API solo para el dictado largo." In English: hybrid transcription, with the local recognizer for the two words and Gemini Live through its API only for long dictation.

The task log `odd/tasks/voice-input.md` records the author's choice for how a dictation ends, "Lo envía solo (Recomendado)" ("Sends itself (Recommended)"), with its text:

> "Al callarte ~1,5 s, el texto va como prompt a la sesión mostrada (por la cola del hub, como el cuadro del chat) y aparece en el chat. Sin tocar el mouse; si Gemini lo entiende mal, lo corriges con otro dictado."

In English: when you go quiet for about 1.5 s, the text goes as a prompt to the session shown (through the hub's queue, like the chat box) and appears in the chat. No mouse; if Gemini misunderstands, you correct it with another dictation. That text was an option offered to the author, and what is recorded is the choice. The code today waits about 2 seconds (`silenceMs = 2_000`), and 4 when the words hang; the README describes those, not the 1.5 seconds of the option.

`PROJECT.md` also records two follow-ups as done: "Fijar el español en el dictado de Gemini Live, para que las frases cortas no salgan en hindi o coreano." ("Fix Spanish in Gemini Live's dictation, so short phrases do not come out in Hindi or Korean."), and the vocabulary: "Vocabulario propio en el dictado (customVocabulary de Gemini Live): darle palabras como «Narsil», «Mastermind», «gentle-ai», «Anduril» o los nombres de los proyectos para que las transcriba bien." ("A vocabulary of its own in dictation: give it words like Narsil, Mastermind, gentle-ai, Anduril or the project names so it transcribes them well.")

#### Reconstruction from the commit history

The voice commands have no recorded request of their own. From `git log` in narsil-mastermind:

- `302afd2` (2026-12-04) "feat(app): change the session shown by voice", then `68403b5` "feat(app): require 'conversación' to change session by voice", so a message that begins with "ve a" is still sent.
- `4808c9a` "feat(app): open a new conversation in a repository by voice", and `dabff7a` (2026-12-09) "feat(app): send a new conversation's draft by voice".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice".
- `072d517` (2026-12-07) "feat(app): schedule a cloud task by voice", and `28ce870` "feat: add a screenshot or a file to a message by voice".
- `5817fd6` (2026-12-05) "fix(voice): let a pause mid-sentence keep the dictation open", the 4-second rule for words that hang.

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). The setup Gemini receives, in `app/voice/gemini.cjs`:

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

What makes words hang, in `app/voice/controller.cjs`:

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

## Common mistakes and how to test it

- **Letting Gemini detect activity.** Then it decides when you spoke, and audio would stream while you are silent. The window says when speech starts and ends.
- **Not setting the language.** Short phrases come out in another language.
- **Ending on every pause.** "Quiero que…" is not a finished message. Look at how the words end.
- **Sending text that was meant as a command.** A message that starts with "ve a" is still a message. Require the unambiguous word, here `conversación`.
- **A key that can reach another host.** `MASTERMIND_GEMINI_ENDPOINT` is taken only for `ws://127.0.0.1` or `ws://localhost`, so the key goes to Google or nowhere.
- **Treating the text as safe.** What Gemini returns is shown as text and sent as a prompt. Never render it as markup.

To test, `node --test --test-timeout=8000 app/test/*.test.mjs` runs the window's tests. In `voice.test.mjs`, "about 2 s of silence after speaking ends the dictation and gives its text" and "a pause where the words so far hang («Quiero que») waits 4 s before ending the dictation" cover the ending, and "a dictation is capped at a minute" the cap. `gemini.test.mjs` has "opens Gemini Live with the key, asks for the transcription only, and starts the activity once set up" and "dictations go to Google, or to a stand-in on this computer, never elsewhere". `vocabulary.test.mjs` checks "never more words than Gemini takes".

## Going further

- Add your own words to `vocabulary.txt`: the names of your clients, your tools, a colleague's name.
- Say a dictation with a long pause in the middle and see which rule ends it.
- Read [Approving by voice](/en/mods/mastermind/approving-by-voice/), where a dictation becomes the answer to a question instead of a message.
- Read [Reading aloud](/en/mods/mastermind/reading-aloud/) for what the window says back.

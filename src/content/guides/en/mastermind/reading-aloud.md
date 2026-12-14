---
title: Reading aloud
description: 'How the Narsil Mastermind window reads answers, reports, warnings and a catch-up card aloud with Fish Audio, using a free model first and a paid one as fallback.'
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

## What it does

The window talks back. It reads with one voice of Fish Audio, so everything sounds the same. What it reads:

- **The shown session's new answers**, as a short spoken summary of one to three sentences, with no titles, paths, file names or code.
- **A report** (an answer in the report format, see guide 13) with the decision first: who it is and how it is, then the decision it needs from you, then the summary.
- **A new warning**, once: the spending brake, a session waiting on you, failing CI, a branch behind (guide 14).
- **Another session finishing or failing**, in a few words, while you look at a different one.
- **A permission or a question waiting for you**, ahead of everything else (guide 11).
- **"Mientras no estabas…"** ("While you were away…"), a card that says what changed when you come back.

The speaker button beside the microphone mutes all of it and stops what is being read. It stays muted across restarts. Pressing the microphone, or saying "Narsil" once the window is silent, also stops the reading and opens a dictation (guide 9).

Reading needs a Fish Audio API key. Guide [Keys and privacy](/en/mods/mastermind/keys-and-privacy/) covers its permission, where it lives and how to revoke it. Without it, the first reading says so and nothing is read.

## How it works inside

### Two models, one fallback

`app/voice/speech.cjs` sends each piece of text to Fish Audio's text to speech (`POST https://api.fish.audio/v1/tts`), with the key as a bearer token and the model in a header, and gets an MP3 back. The page never holds the key.

The free model, `s3-pro-free` (fair use), reads first. When it refuses with a 429 or a 402, the paid model, `s3-pro` (about USD 15 per million characters, as the README says), reads that piece and keeps reading for an hour. Then the free one is tried again. If the paid model fails too, the next piece asks the free one again. The note under the chat says when the change happens: `El modelo gratis de Fish Audio no respondió: leo con el de pago.` ("The free Fish Audio model did not answer: I am reading with the paid one.") and `Fish Audio vuelve a leer con el modelo gratis.` ("Fish Audio is reading with the free model again.").

The voice is one of Fish Audio's library, chosen by the id in its address (`fish.audio/m/<id>`, 32 characters), in `MASTERMIND_TTS_VOICE` or `fish-voice.txt`. Without one, Fish Audio picks its own.

### Pieces of 300 characters

The page splits a reading at sentence ends into pieces of at most 300 characters, and fetches the next while one plays, at most two at once. The size is a measured choice. The commit message says the free model took over 30 seconds for pieces near 1,200 characters, so the window dropped them; at 300 characters a piece takes 6 to 11 seconds and lasts 15 to 29 seconds of speech, so the next is ready before the current one ends. A sentence ends at its marks followed by a space, so `README.md` is not read as "README. md".

### The summary: Haiku, one call per turn

Read whole, an answer brings its titles, paths and lists into the voice. So after each turn of the main conversation, while the window is open, the mod asks Haiku for a summary (`hooks/speak.ts`). Its instruction says to reply with one to three short sentences in the answer's language, with what was done or found and any question the answer asks you, kept as a question. It must use no headings, lists, Markdown, code, paths, file names, links or identifiers, and reply `NONE` when there is nothing worth saying.

It is one call per turn and it is counted in the session's cost. The window waits up to 20 seconds for it. Without one, because Haiku failed or is slow, it reads the answer's first two sentences, without titles, paths or file names.

### Reports, decision first

A report is not summarized. The window reads its own lines: the session's name and its status (`necesita una decisión`, `terminó`…), then `DECISION` unless it is "none", then `SUMMARY`, and nothing else. For example, in the end-to-end check of the task log: `e2e necesita una decisión. ¿Sigo con el paso 9? (Sí / No). El paso 8 está listo.` ("e2e needs a decision. Shall I go on with step 9? (Yes / No). Step 8 is ready.") Putting the decision first means you can stop listening after one sentence.

### What is not read

What is already there when the window opens, or when you switch session, is not read as news. Neither is a chat a session rebuilds (when it starts, resumes or reloads, or the hub restarts), which is already old. Picking a session in Conversaciones, or by voice, reads its last answer on purpose. Code blocks, tables, link addresses and long paths are skipped.

### Other sessions and warnings

While you look at one session, the window says when another finishes (`pet terminó.`) or fails (`pet tiene un error.`). One that waits on a permission, a question or a decision is read from Warnings: `pet espera una decisión.` Warnings are read when they appear, once.

### "Mientras no estabas…"

When you come back to the computer, after 15 minutes without using it, a lock or a sleep (`app/presence.cjs`), or when you open the window, a card over the map says what changed since you left, and the window reads it. It is built from plain templates in `app/renderer/briefing.js`, with no model, in this order: what waits on you, the sessions that finished, left the hub, failed or opened, the pull requests whose CI fails, the ones whose CI passed and wait for your review, then the limits. While you are here, the window notes the sessions every minute and compares with the note of when you left. When nothing changed there is no card. The card closes with `Entendido` ("Understood").

### The window does not hear itself

While the window reads, and for 3 seconds after, "Narsil" opens no dictation (guide 8), so its own voice cannot open one. A reading never says "Confirmo". While an ask waits for "Confirmo" or its answer, the rest of the reading waits.

## Build it with Claude

Ask Claude for a speaker with a fallback. The parts that matter are the queue, the piece size and the key staying out of the page.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app, add a `speech.cjs` for the main process with a function `say(text)` that the page can call. It sends the text to `https://api.fish.audio/v1/tts` with `authorization: Bearer <key>` and a `model` header, body `{ text, format: "mp3", reference_id? }`, and returns the audio as base64. Read the key from `FISH_API_KEY`, else the first line of `fish-key.txt`, on every call. Use the model `s3-pro-free` first; when it answers 402 or 429, use `s3-pro` for that piece and for an hour, then try the free one again. Refuse redirects, so the key never follows one. Allow at most two requests at once. Never put the key in an error. In the page, a queue splits a reading at sentence ends into pieces of at most 300 characters and fetches the next while one plays. Test the fallback with a fake server on 127.0.0.1 that answers 429.

### What to check in Claude's answer

1. The key is read in the main process and appears nowhere in the page, in an error or in a log.
2. Only 402 and 429 move to the paid model, and the paid model's choice lasts an hour.
3. Fetches refuse redirects, because a redirect would carry the key's header to another host.
4. Pieces are short, and the next is fetched while one plays.
5. A fake endpoint is accepted only on `127.0.0.1` or `localhost`.

If a check fails, tell Claude what you see: "a long answer is read with long gaps between sentences".

### How the author asked for it

This one is recorded. `docs/project/PROJECT.md` quotes the idea:

> "Voz de salida: lee en voz alta qué se va a aprobar y el resumen de cada reporte, con la decisión primero."

In English: voice output reads aloud what is about to be approved and each report's summary, with the decision first.

The same file shows the decision that changed the engine. A first idea, now struck out, was "Voz de salida solo con Google (Gemini), para que todo suene parejo" ("Output voice only with Google (Gemini), so everything sounds even"). It was replaced by:

> "Voz de salida con Fish Audio: el modelo gratis s3-pro-free primero y el de pago s3-pro como respaldo durante una hora; lee en fragmentos de hasta 300 caracteres (PR #13 y #14)."

In English: output voice with Fish Audio: the free model first and the paid one as a fallback for an hour; it reads in pieces of up to 300 characters. The record gives no reason beyond the entry, so the reason comes from the commit.

For the catch-up card, the entry reads: "Informe al abrir la ventana ("mientras no estabas…"): qué sesiones terminaron, cuáles esperan una decisión, qué PR tienen la CI fallando o esperan revisión, y en qué van los límites. Armado con plantillas sobre datos del hub y de gh, sin modelo; se lee en voz alta con la decisión primero." In English: a briefing when the window opens, which sessions finished, which wait on a decision, which pull requests have failing CI or wait for review, and where the limits are; built with templates over the hub's and `gh`'s data, with no model; read aloud with the decision first.

#### Reconstruction from the commit history

The Haiku summary has no recorded request. From `git log` in narsil-mastermind:

- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback". Its message: "Gemini TTS ran out of its free daily quota."
- `2ff5ba3` (2026-12-04) "fix(app): read in pieces of 300 characters and wait up to a minute for Fish Audio".
- `6e73de5` "fix(voice): read a Haiku summary of each answer and never a rebuilt chat". Its message says a rebuilt chat got fresh times in the hub, so the window read old answers again.
- `0f0045b` "fix(app): keep the Fish Audio key out of the terminal's shell".

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). The two models in `app/voice/speech.cjs`:

```js
const FREE_MODEL = 's3-pro-free'
const PAID_MODEL = 's3-pro'
// Refusals of the free model that the paid one may not have: fair use spent (429) or no credit for it (402).
const FREE_REFUSALS = new Set([402, 429])
const PAID_RETRY_MS = 60 * 60 * 1000
```

The request, with its redirect rule:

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

What Haiku is told, in `hooks/speak.ts`:

```ts
const SYSTEM = [
  "You turn a coding assistant's answer into what a voice reads aloud to its user.",
  'Reply with one to three short sentences in the language of the answer: what was done or found, and any question',
  'the answer asks the user, kept as a question.',
  'No headings, lists, Markdown, code, file paths, file names, links or identifiers: say what they are about instead.',
  'Reply NONE when there is nothing worth saying.',
].join(' ')
```

## Common mistakes and how to test it

- **Reading the whole answer.** Titles, paths and lists are noise in a voice. Summarize, and skip code.
- **Pieces that are too long.** A long piece makes the free model slow, and the window drops it. Keep them short.
- **Following a redirect with the key's header.** It leaks the key to another host. Refuse redirects.
- **Reading old news.** A chat the hub rebuilds gets fresh times. Mark rebuilt entries and never read them.
- **Letting the voice open the microphone.** Ignore the wake word while reading, and for a moment after.
- **Not saying which model reads.** The paid one costs money. The note under the chat says when it starts.
- **Sending text you did not mean to send.** What the window reads leaves your computer as text. A muted speaker sends nothing.

To test, `node --test --test-timeout=8000 app/test/*.test.mjs` in narsil-mastermind. In `speech.test.mjs`, "when the free model refuses (429 or 402), the paid one reads it, and keeps reading for a while before the free one is tried again" covers the fallback, and "at most two pieces are fetched at once" the queue. In `speech-page.test.mjs`, "a report is read as who and how it is, then the decision, then the summary" covers the order, and "the reader never reads entries a session rebuilt, which are already old" the old news. `briefing.test.mjs` covers the catch-up card.

## Going further

- Try your own voice id in `fish-voice.txt` and listen to a report with it.
- Mute the speaker and watch what the window still shows under the chat.
- Read [Approving by voice](/en/mods/mastermind/approving-by-voice/) for what the window reads before it asks you to confirm.
- Read [Plan and warnings](/en/mods/mastermind/plan-and-warnings/) for the warnings it reads.

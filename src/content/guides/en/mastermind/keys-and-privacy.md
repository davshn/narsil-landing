---
title: Keys and privacy
description: "Which keys Narsil Mastermind uses (the hub's token, the window's key, a Gemini key and a Fish Audio key), where each is kept, how to revoke it, and what leaves your computer and what never does."
route: mastermind
order: 17
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hooks/hmac.ts
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: app/window-key.cjs
  - repo: mastermind
    path: app/voice/gemini.cjs
  - repo: mastermind
    path: app/voice/speech.cjs
  - repo: mastermind
    path: app/terminal.cjs
  - repo: mastermind
    path: hooks/speak.ts
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
---

## What it does

A voice assistant that can approve permissions is a program you must trust, so this guide lists every secret it uses and every byte that leaves your computer. There are four secrets and four kinds of traffic.

**The four secrets**

| Secret               | What it protects                                    | Who makes it       |
| -------------------- | --------------------------------------------------- | ------------------ |
| The hub's token      | The hub, which listens on `127.0.0.1` only          | The mod, once      |
| The window's key     | The replies to permissions and the dictated prompts | The window, once   |
| A Gemini API key     | Dictation                                           | You, at Google     |
| A Fish Audio API key | Reading aloud                                       | You, at Fish Audio |

Narsil Mastermind uses no Anthropic API key. Claude Code keeps working on your Claude subscription, as it always did.

**What leaves the computer**

- **Audio from your microphone** goes to Gemini only while a dictation is open: from "Narsil" or the microphone button until the dictation ends. Nothing is sent while you do not dictate.
- **Text to Fish Audio** goes when the window reads aloud, unless the speaker is muted: a short summary of an answer, a report, a warning, or a permission or question read to you.
- **Package names and versions** go to OSV.dev when the window checks a folder for vulnerabilities (guide [15](/en/mods/mastermind/vulnerabilities/)). No key is needed.
- **Haiku requests** go to Anthropic, through your own session: a suggested next message and a spoken summary, one each per turn, counted in the session's cost.

**What never leaves, or never works**

- Approving does not depend on the cloud. "Confirmo" is heard by Windows' own recognizer on your computer.
- The hub's token never goes to the port in a request.
- The mind map gets a short label and a station, never a command, a file's contents, a search pattern or a query.
- Neither key is ever sent to another host, and neither is put in the page.

## How it works inside

### The hub's token and signed requests

The first session that starts the hub makes a token and keeps it in the mod's store, so every session uses the same one. The hub writes `hub.json` with its port and token in the hub's folder (`MASTERMIND_STATE_DIR`, by default `%LOCALAPPDATA%\narsil-mastermind`), which belongs to your Windows user.

A session never sends the token. Another local program could have taken the port while no hub ran, and it would learn the token from the first request. So the mod signs each request instead. The header `x-mastermind-sign` holds an HMAC-SHA256 under the token of `request\n<nonce>\n<method>\n<path and query>\n<body>`, with a new 32-digit nonce every time. The hub answers with `x-mastermind-proof`, an HMAC of its own answer, and the mod takes an answer only with that proof on it. An answer without it counts as a hub that is down, so permissions go to the usual prompt. Commit `21bb12d` (2026-12-13) made the change: "sign the mod's requests so a program on the hub's port gets no token and approves nothing". `hooks/hmac.ts` holds the HMAC in plain code, so signing takes no turn of the event loop.

The hub also answers only requests addressed to `127.0.0.1:<port>` or `localhost:<port>`, against DNS rebinding, and refuses a body over 1 MB.

### Why the token is not enough

Every session reads the token, because it is in `hub.json` and in the store. If it were enough, a session could answer its own permission. So the replies and the dictated prompts need a second secret, the **window's key**: a header `x-mastermind-window`. The window makes it once, 32 random bytes as 64 hexadecimal digits, and keeps it encrypted for your Windows user with Electron's `safeStorage`, in a file called `window-key` of its own data folder. Where the system cannot encrypt, the key is not saved and lasts as long as the window. The hub keeps only the key's hash, and forgets it when it quits.

The README says what this is worth: it "raises the cost of an attack rather than closing it". A program running as you can still decrypt the key, or register one before the window opens.

### The mod keeps itself away from the hub's files

`hooks/hub-guard.ts` asks Claude's own prompt, never the window or the voice, for any call whose input names `hub.json`, the mods' store (`.claude\plugins\store`, where the token is kept), another file in the hub's folder or the hub's port. It reads the input as written, so a path or address put together by a script is not seen. The hub's files are the one place where "approve by voice" stops.

### The Gemini key

Dictation needs a Gemini API key. The window's main process (never the page) reads it on every dictation, from one of two places:

- the environment variable `GEMINI_API_KEY`;
- the first line of `gemini-key.txt` in the hub's folder.

Because it is read each time, adding it needs no restart. Without a key, "Narsil" says it is missing and nothing is sent. The key goes to Google over a WebSocket and nowhere else: `MASTERMIND_GEMINI_ENDPOINT` accepts only `ws://127.0.0.1:<port>` or `ws://localhost:<port>`, for checks on your own machine, and any other value is ignored. An error message hides the key. Audio is sent only between the start of a dictation and its end, and a dictation drops after 10 seconds with no speech and ends at a minute.

### The Fish Audio key

Reading aloud needs a Fish Audio API key: `FISH_API_KEY`, or the first line of `fish-key.txt` in the same folder. The voice is one of Fish Audio's library, named by the 32-character id in its address, in `MASTERMIND_TTS_VOICE` or `fish-voice.txt`. The window sends the text to `https://api.fish.audio/v1/tts` with the key as a bearer header, and never follows a redirect, because the header would go with it. It reads with a free model first, `s3-pro-free`, and when that refuses (fair use spent or no credit) it uses the paid one, `s3-pro`, for an hour. The note under the chat says when the paid model starts.

### Keeping the keys from what runs in your shell

The window's terminal starts PowerShell for you. Its environment is filtered, so `GEMINI_API_KEY`, `FISH_API_KEY` and every `MASTERMIND_*` setting stay out of it. A program you run there never sees the keys. The voice's file search never finds a hidden file, a key store (`.pem`, `.key`, `.keystore`, `.tfvars`, `id_rsa`), `hub.json`, or a file whose name says key, token, password, credential or secret, so a spoken "agrega el archivo" cannot attach one.

### What text goes to Fish Audio, exactly

- A short spoken summary of each answer, which Haiku writes without titles, paths, file names or code. Without one, the answer's first two sentences.
- A report's decision and summary.
- A new warning, once.
- A permission or question while it waits for you: who asks, for which tool and what it does ("e2e pide permiso para Bash: npm test. ¿Lo apruebas?"). A permission whose detail is over 400 characters is not read; it stays on its card.

So a short command does reach Fish Audio when the window reads it. Mute the speaker if that is too much. Everything is still on the card.

### The Haiku requests

After each turn, the mod asks Haiku for two short things: a guess at your next message (from your last message and Claude's answer, each cut to its end) and a spoken summary of the answer (an answer's first 4,000 and last 2,000 characters when it is long). Both are one call per turn, made through your own Claude Code session, and counted in the session's cost. They run only while the window is open.

### How to revoke each secret

- **The hub's token:** it is made once and kept in the mod's store. The README documents no rotation. A reasonable way, which this guide did not test: end the hub's process, delete the token from the store, and start a new session so the mod makes another.
- **The window's key:** delete the `window-key` file in the window's data folder. The window makes a new one. The hub keeps the first one it was given until it quits, so quit the hub too.
- **The Gemini key:** delete it at Google, in the page where you created it (Google AI Studio's API keys), then remove `GEMINI_API_KEY` and `gemini-key.txt`. Deleting only the file leaves the key alive at Google.
- **The Fish Audio key:** delete it in the API keys page of your Fish Audio account, then remove `FISH_API_KEY` and `fish-key.txt`.

### The minimum permission

The code needs no more than a key for each service's single use: a Gemini key that reaches Gemini Live's WebSocket (the model `gemini-3.5-transcribe-live` by default) and a Fish Audio key that can call text to speech. Make each key only for this mod, never reuse a key from another project, and restrict it to the one API where your provider lets you restrict a key. The free tier is enough to start. The author's note on the Gemini tier, in `docs/project/PROJECT.md`: moving to the paid tier "se hace en Google activando la facturación" (is done at Google by turning on billing), and the app does not know or show which tier you are on.

## Build it with Claude

Ask Claude for a small program that reads a secret from two places and sends it to one host only. The idea it must get right is that the secret never reaches the page, a log or another host.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app's main process, add a `readSetting` function that returns an API key from an environment variable `EXAMPLE_API_KEY`, or else the first line of `example-key.txt` in a state folder (strip a BOM and take only the first line), and only when it matches `^[A-Za-z0-9._-]{20,200}$`. Read it on every request, not at start. Call `https://api.example.com/v1/speak` with it as a `Bearer` header and `redirect: 'error'`. Accept an override endpoint through `EXAMPLE_ENDPOINT` only when it is `http://127.0.0.1:<port>` or `http://localhost:<port>`. Never pass the key to the page through the preload, and filter `EXAMPLE_API_KEY` out of any shell the app starts. Add tests for the file, the environment, a malformed key, a remote override and a redirect.

### What to check in Claude's answer

1. The key is read in the main process, on each call, and no preload function returns it.
2. A key that does not match the shape is treated as missing, never sent.
3. `redirect: 'error'` is set, so the header never follows a redirect.
4. The endpoint override rejects every host except the local ones.
5. The key's name is filtered out of the environment of a child shell, and the key file is in `.gitignore`.

If a check fails, tell Claude what you see: "a remote URL in the endpoint variable was accepted and the key would go there".

### How the author asked for it

This one is recorded in part. `docs/project/PROJECT.md` and the `odd/tasks/` logs keep the author's words about the keys.

#### Recorded: the constraint and the tier

The project's constraints in `docs/project/PROJECT.md`:

> "Claude Code usa la suscripción, sin API key de Anthropic; el dictado usa una clave de la Gemini API y la lectura una de Fish Audio."

In English: Claude Code uses the subscription, with no Anthropic API key; dictation uses a Gemini API key and reading aloud one from Fish Audio. The same list asks for "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba" (approving by voice demands a distinct confirmation word and reading aloud what is approved) and "Ignora el audio de fondo" (ignore background audio).

The idea for the tier, as `PROJECT.md` keeps it:

> "Gemini API empieza en el nivel gratuito; pasar al pago se hace en Google activando la facturación. La app no sabe ni muestra en qué nivel está."

In English: the Gemini API starts at the free tier; moving to paid is done at Google by turning on billing; the app does not know or show which tier it is on. The voice input log (`odd/tasks/voice-input.md`, S3) repeats the first constraint, and its assumptions say the key is read by the main process, and "Without a key, the window says so and nothing is sent."

#### Recorded: why the window has a key

The message of commit `5d443e4` (2026-12-13) says why: "The hub's token is every session's and sits in hub.json, so a session that read it could answer its own permissions. The window now registers a key of its own, kept encrypted for the user, and the hub refuses the window's routes without it. The mod's guard also covers the mods' store, where the token is kept."

#### Reconstruction from the commit history

- `dc04745` (2026-12-04) "fix(app): accept Google's AQ. API keys and keep key files out of git".
- `1e24b78` (2026-12-04) "fix(app): never follow a redirect with the Gemini key".
- `b8eab16` (2026-12-04) "feat(app): read aloud with Fish Audio, free model first and the paid one as fallback".
- `618e458` and `0f0045b` (2026-12-12) keep the window's secrets, then the Fish Audio key, out of the terminal's shell.
- `21bb12d` and `5d443e4` (2026-12-13) sign the mod's requests, then add the window's key.
- `d4566c0` and `6e73de5` (2026-12-13, 2026-12-14) add the two Haiku requests of each turn.

## Reference code

These excerpts are quoted as they are from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

From `app/voice/speech.cjs`, how a setting is read, the environment first and then a file:

```js
function readSetting({ env, stateDir, name, file, shape }) {
  const fromEnv = env[name]?.trim()
  if (fromEnv && shape.test(fromEnv)) return fromEnv
  const fromFile = firstLine(stateDir, file)
  return fromFile && shape.test(fromFile) ? fromFile : undefined
}
```

From the same file, the request that never follows a redirect:

```js
headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, model },
body: JSON.stringify({ text, format: 'mp3', ...(voice ? { reference_id: voice } : {}) }),
// Never follow a redirect: the key's header would go with it.
redirect: 'error',
```

From the same file, the only override the endpoint accepts:

```js
const LOCAL_ENDPOINT = /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}(\/[^?#\s@]*)?$/
```

From `app/terminal.cjs`, the secrets kept out of the shell:

```js
const shellEnv = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(GEMINI_API_KEY|FISH_API_KEY|MASTERMIND_)/i.test(key)),
  )
```

The key files are listed in the repository's `.gitignore` as `gemini-key.txt` and `fish-key.txt`.

## Common mistakes and how to test it

- **Putting a key in the page.** The page runs sandboxed and reaches the voice only through preload calls. Give it audio and text, never the key.
- **Following a redirect with a header.** `redirect: 'error'` costs nothing and closes the hole.
- **Accepting any endpoint from the environment.** An override that takes a remote URL sends the key there. Take only `127.0.0.1` and `localhost`.
- **Starting a child shell with the whole environment.** Filter the secrets out.
- **Using the token as the proof of a person.** Every session reads it. Answers to permissions need a key only the window holds.
- **Committing key files.** `gemini-key.txt` and `fish-key.txt` are in the repository's `.gitignore`. Keep your own key files out of git the same way.
- **Believing deleting a file revokes a key.** Revoke it at the provider first.

To test, `node --test --test-timeout=8000 hub/server.test.mjs` runs the hub's signing and key checks, and `node --test --test-timeout=8000 app/test/*.test.mjs` runs the window's key, speech, Gemini and terminal tests. The mod's side runs with `claude plugin test .`, which covers `hooks/hmac.test.ts`. The window's tests include `app/test/window-key.test.mjs`, `gemini.test.mjs` and `speech.test.mjs`. By hand: with the speaker muted and no keys set, ask for something. Nothing should leave but Claude's own traffic, and "Narsil" should say the Gemini key is missing.

## Going further

- Guide [9](/en/mods/mastermind/dictation/) and guide [10](/en/mods/mastermind/reading-aloud/) are the two features that use the keys.
- Guide [11](/en/mods/mastermind/approving-by-voice/) explains why a lone "Confirmo" approves only what was just read.
- Move the keys from files to the Windows credential store. Which part of the window would read them?
- Put the Haiku requests behind a switch for people who do not want one more call per turn.

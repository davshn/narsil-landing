---
title: The window
description: 'How the Narsil Mastermind window is built: an Electron app that reads the hub, shows every conversation, keeps the page sandboxed and opens on the screen you work on.'
route: mastermind
order: 4
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/preload.cjs
  - repo: mastermind
    path: app/hub-client.cjs
  - repo: mastermind
    path: app/page-protocol.cjs
  - repo: mastermind
    path: app/daylight.cjs
  - repo: mastermind
    path: app/renderer/app.js
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## What it does

The window is where you see and decide. It is an Electron app, in `app/`, and it is the only part of Mastermind with a screen. One window shows every conversation the hub knows, with the one that most needs you in front.

The README lays it out. The live mind map of a session sits at the top of the centre. Around it are the panels: Brief and Ideas on the left, Conversaciones ("Conversations"), Plan and Warnings on the right. The chat takes the rest of the centre. Over the map, a card appears for every permission or question waiting for you. At the top are the plan's limits, Narsil's level and the state of the hub. The window has no File, Edit or View bar: the code calls `Menu.setApplicationMenu(null)`.

You rarely have to open it. A conversation of the Claude app opens it as it starts, and again at your first message, when it is closed and Electron is installed beside the mod. The window runs once: a second start "quits at once" (`app.requestSingleInstanceLock()` in `app/main.cjs`).

Each of the next guides takes one piece of it: the [mind map](/en/mods/mastermind/mind-map/), the [chat and prompts](/en/mods/mastermind/chat-and-prompts/), the [cards](/en/mods/mastermind/permissions-and-questions/), the [panels for plan and warnings](/en/mods/mastermind/plan-and-warnings/), [projects](/en/mods/mastermind/projects/) and the [voice](/en/mods/mastermind/the-ear/). This guide is about the window as a program: what it runs on, what it may do, and where it opens.

## How it works inside

### It only talks to the hub

The window never touches a Claude Code session. Everything it shows comes from the [hub](/en/mods/mastermind/the-hub/), and everything you decide goes back through the hub: the mod of each session reads it at its next beat.

The page polls: `app/renderer/app.js` sets `POLL_MS = 1000` for the sessions and map round, and `ASK_POLL_MS = 250` for the asks, "so a permission is read as soon as it arrives". The window also beats to the hub every 3 seconds (`BEAT_MS` in `app/main.cjs`), which is how the hub knows the window is open. The hub counts it as open for 10 seconds after the last beat.

### Two worlds: the page and the main process

Electron splits an app into a main process, which has Node and the operating system, and a page, which is a web page. The window keeps everything sensitive in the main process:

- The **main process** reads `hub.json`, holds the token and the window's key, runs the terminal and the browser, copies attachments, reads the project record and opens links.
- The **page** (`app/renderer/`) draws things and has no way to do anything but ask the main process through a short list of named calls.

The page is created sandboxed, with context isolation on and Node integration off. That is `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` in `app/main.cjs`. The preload, `app/preload.cjs`, is the page's only way out. Its header says so: "the page's only way out: the sixteen calls of bridge.cjs, by name, and the voice". The page never holds the token, the Gemini key or the Fish Audio key; the header adds "the token, the Gemini and Fish Audio keys and every check stay in the main process".

Each call is one line in the preload:

```js
const call =
  (name) =>
  (...args) =>
    ipcRenderer.invoke(`hub:${name}`, ...args)
```

and the main process checks every call before passing it on. The README lists what that means in practice: a reply is exactly an allow, a deny with an optional reason, or text answers; `project` takes only a session id, never a path; a session's folder is used only when it is a folder on this machine, with its drive, "never a network share, to whose server Windows would send your credentials".

### A page served from its own scheme

An early version loaded the page from `file:`. That let the page's `script-src 'self'` take any script on the disk. `app/page-protocol.cjs` fixes it: the page is served under `mastermind://app/`, and the handler gives only the files of `app/renderer` and of xterm, by file type. The file's comment says the reason: "under this scheme 'self' is only what is served here". The commit is `3f5c14b` (2026-12-13), "fix(app): serve the window's page from a scheme of its own, not from file:".

### How the window finds the hub

`app/hub-client.cjs` reads `hub.json`, the file the hub writes with its port and token, on every request. A hub that restarted with a new port or token is found without restarting the window. The client sends the token in `x-mastermind-token` and, when it has one, the window's key in `x-mastermind-window`. The README adds that the window "sends the token to a new port only after it answered `/health` as the hub".

The window makes its key once and keeps it encrypted for your Windows user, using Electron's `safeStorage`, in a file called `window-key`. Where the system cannot encrypt, the key is not saved and lasts as long as the window. If another program registered a key first, the window says so and can only read until the hub starts again.

### Where it opens

The window opens maximized on the screen the Claude desktop app is on. `app/claude-screen.ps1` reads where Claude's window is, in physical pixels, and the window opens on the screen nearest it. If Claude is minimized or not open, or the locator takes more than 4 seconds, it opens on the screen under the mouse. The window has its own taskbar entry, set with `app.setAppUserModelId('narsil-mastermind')`, so Windows shows Narsil's face as the icon and not Electron's.

### Light by day, dark by night

From 6:00 until 18:00 by the PC's clock the window is light, and the rest of the day dark. `app/daylight.cjs` is a few lines:

```js
/** Day runs from 6:00 until 18:00. */
const isDay = (hour) => hour >= 6 && hour < 18
```

It sets `nativeTheme.themeSource` and checks again every minute, so the styles, the map and Narsil follow. The file's comment says the rule is narsil-skin's, and that both must change together "or the Narsils stop switching as one". `MASTERMIND_THEME=light` or `dark` holds one scheme, for screenshots.

### How the mod brings it up

The mod, not the user, starts the window. `hooks/window.ts` has three small functions:

- `isWindowOpen` asks the hub's `GET /window`, which says whether the window beat recently.
- `openWindow` starts Electron through PowerShell's `Start-Process`, from `app\node_modules\electron\dist\electron.exe` under the plugin's folder, and does nothing if that file does not exist or the system is not Windows.
- `showWindow` asks the hub to focus this conversation (`POST /focus`), then starts the window if it is closed. An open window comes to the front on that conversation, and a closed one opens on it.

Idea and orchestrator mode call `showWindow`, which is why `/idea` and `/orquestar` bring the window up.

## Build it with Claude

The exercise: an Electron window that reads a local server through a locked-down preload. That is the pattern that matters here, more than any panel.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In a folder `app/` of my project, create a small Electron app (CommonJS, `main.cjs`, `preload.cjs`, `renderer/index.html`, `renderer/app.js`). The window must use `sandbox: true`, `contextIsolation: true` and `nodeIntegration: false`, and have no menu. The page may not load from `file:`: serve `renderer/` under a custom scheme `myapp://app/` with a handler that only returns files inside `renderer/`, by extension. The page gets exactly two calls from the preload: `sessions()` and `reply(id, decision)`, each through `ipcRenderer.invoke`, and the main process validates `decision` is `'allow'` or `'deny'` before anything else. The main process reads `hub.json` (`{ port, token }`) from `%LOCALAPPDATA%\my-hub` on every request and talks to `http://127.0.0.1:<port>`; the page never sees the token. The page polls `sessions()` once a second and draws a list. Allow only one instance of the app. Do not invent Electron options: check the Electron docs for `protocol.handle`, `safeStorage` and `requestSingleInstanceLock`.

### What to check in Claude's answer

1. The three web preferences are set exactly as asked, and the preload uses `contextBridge.exposeInMainWorld`, not a global assignment.
2. The preload exposes named calls only. It must not expose `ipcRenderer` itself.
3. The scheme handler refuses paths that leave `renderer/`, including `..` segments.
4. The token is read in the main process and never appears in any file under `renderer/`.
5. The main process validates the argument of each call, not just the page.
6. A second launch quits, and the app does not crash when `hub.json` is missing.

If the answer exposes a generic "invoke any channel" function, ask for it to be replaced with fixed calls.

### How the author asked for it

This one is recorded. The window comes from the concept idea in `docs/project/PROJECT.md` (id `dzdprx`, marked done):

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

In English: the concept window: in the centre, narsil-check's mind map with all its functionality; around it Brief, Files, Ideas, Plan, Next steps and Warnings; a concept image or flow diagram box depending on the project type; and the chat with its text box as in the app.

Plan step 4 puts it in order: "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo" (an Electron window with the concept's design: narsil-check's mind map ported to the centre; Brief, Files, Ideas, Plan, Next steps, Warnings and Concept/diagram panels around it; the chat below).

The task log `odd/tasks/window.md` records the author's choice on how to answer a permission, as its spec S3:

> "Mostrarlos con botones (Recomendado)"

In English: show them with buttons (Recommended). That option, in the log's words, was: the window shows each permission, whole, and each question with its options, and you answer with a click there. The log's entry L1 records the author starting the step with "Paso 4" ("Step 4").

Two things changed afterwards, and the README shows the later state: the 30-second wait in that option is gone (the mod waits with no limit while the window is open, from commit `c246f4b`, 2026-12-06), and the "dark theme only" assumption became light by day and dark by night, with the idea `saqezp` in `PROJECT.md`: "Ventana clara de día y oscura de noche, como todos los Narsil (claro de 6:00 a 18:00 por el reloj del PC)" (light window by day and dark by night, like every Narsil, light from 6:00 to 18:00 by the PC's clock).

#### Reconstruction from the commit history

The window arrived in one pull request of several commits (2026-12-03), per `git log -- app/`: `c704f41` "feat(app): reach the hub from the main process and beat while the window is open", `008f509` "feat(window): port narsil-check's mind map drawing and board", `ee6a73e` "feat(window): lay out the concept around the live map and chat" and `9a436bc` "feat(window): answer permissions and questions with a click". Its hardening followed: `3f5c14b` (the page's own scheme) and `5d443e4` (2026-12-13), "fix: take a reply or a message for a session only with the window's own key".

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). The page's way out, from `app/preload.cjs`:

```js
const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = name => (...args) => ipcRenderer.invoke(`hub:${name}`, ...args)

contextBridge.exposeInMainWorld('mastermind', {
  sessions: call('sessions'),
  events: call('events'),
  chat: call('chat'),
  asks: call('asks'),
  prompt: call('prompt'),
  decide: call('decide'),
  reply: call('reply'),
  ...
```

How the mod asks the window to show a conversation, from `hooks/window.ts`:

```ts
export async function showWindow($: EngineInterface): Promise<Shown> {
  const sessionId = await hostSessionId($)
  if (sessionId && (await ensureHub($).catch(() => false))) {
    await hubFetch($, '/focus', { method: 'POST', body: { sessionId } })
  }
  if (await isWindowOpen($)) return 'open'
  return (await openWindow($).catch(() => false)) ? 'opening' : 'closed'
}
```

And the window's one-instance rule, from `app/main.cjs`:

```js
if (!app.requestSingleInstanceLock()) app.quit()
```

## Common mistakes and how to test it

- **Turning off isolation to make the page simpler.** Without `sandbox` and `contextIsolation`, a page that renders Claude's text could reach Node. Keep the preload narrow.
- **Putting the token in the page.** Read it in the main process, send it from there.
- **Loading the page from `file:`.** Its `'self'` is the whole disk. Use a scheme of your own.
- **Opening a second copy.** Two windows would both answer permissions. Take the single-instance lock.
- **Believing the window must stay open for work to continue.** It does not. While it is closed, permissions and questions go to the usual prompt, and sessions keep running.
- **Starting it with the mod not installed beside Electron.** `openWindow` returns false without `app\node_modules\electron\dist\electron.exe`. Run `npm install` in `app/`.

To test: the window has its own suite, `node --test --test-timeout=8000 app/test/*.test.mjs`. It covers, among others, `app/test/hub-client.test.mjs` for the hub client and `app/test/daylight.test.mjs` for the light and dark rule. For a quick check by eye, open the window and look at the hub's state at the top: it says whether the window reaches the hub. `MASTERMIND_THEME=dark` shows the night scheme during the day.

## Going further

- `app/main.cjs` documents `MASTERMIND_SCREENSHOT=<file.png>`: the window draws itself, saves the picture and quits, after `MASTERMIND_SCREENSHOT_DELAY_MS` (default 3000). It is a handy way to test the layout without watching it.
- Read `app/renderer/app.js` for how the page decides which session to show: it opens on the one that most needs you and changes only when you pick another or ask by voice.
- The [next guide](/en/mods/mastermind/mind-map/) takes the centre of the window: the map and its stations.

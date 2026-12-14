---
title: The mind map
description: "How each session classifies its own tool calls into ten stations and sends the hub only a station and a short label, never a command or a file's contents, for the window to draw."
route: mastermind
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hooks/map/feed.ts
  - repo: mastermind
    path: hooks/map/stations.ts
  - repo: mastermind
    path: hooks/map/words.ts
  - repo: mastermind
    path: hooks/map/classify.test.ts
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: app/renderer/map/board.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## What it does

Claude can run for minutes and touch dozens of files. The mind map answers "what is it doing right now?" with one picture instead of a scrolling log. It sits at the top of the centre of the window, above the chat, and it draws the session you are looking at.

Claude's work lands on ten **stations**. The window shows them with Spanish names:

| Station     | Meaning  | What lands there                                                     |
| ----------- | -------- | -------------------------------------------------------------------- |
| `Tú`        | You      | Your messages, Claude's answers, questions and files for you.        |
| `Modelo`    | Model    | Each model step, a model switch, a context compaction.               |
| `Memoria`   | Memory   | Memory servers you name. Empty by default.                           |
| `Archivos`  | Files    | Reads, edits and searches, and shell commands that only touch files. |
| `Terminal`  | Terminal | Any other command.                                                   |
| `Red`       | Network  | Web fetches and searches, network commands, most MCP tools.          |
| `Navegador` | Browser  | Browser tools such as Claude in Chrome.                              |
| `Agentes`   | Agents   | Subagents and background work.                                       |
| `Skills`    | Skills   | Skills, tool search and the plugin catalogue.                        |
| `Hooks`     | Hooks    | A hook that refused a call, asked, or took a moment.                 |

Around them the README lists what the picture shows: pulses along the spokes, faults, subagents, background tasks, the model and its step, a ring for how full the context is, and Narsil at the core. Its section is titled `Mapa mental` ("Mind map"). Narsil herself is the subject of [Narsil's levels and mood](/en/mods/mastermind/narsil-levels-and-mood/).

Entries carry short labels in Spanish: `mensaje nuevo` ("new message"), `respuesta lista` ("answer ready"), `turno interrumpido` ("turn interrupted"), `opus 5.5 · paso 3` (model and step), `compactando el contexto` ("compacting the context"), `pidió permiso: Bash` ("asked permission: Bash").

## How it works inside

The map is not a feature of the window alone. The mod in each session decides what a call means, and the window only draws what it is told. The split matters for privacy, and it is the main idea of this guide.

### The classification runs inside the session

`hooks/map/classify.ts` takes a tool's name and input and returns a station and a label. Only that pair leaves the session. The README states the rule: the hub gets "a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only."

The code is a little more exact than that sentence in two places, so read the code:

- A file's label is the **last two parts** of its path, such as `src/app.ts` (`lastTwo`).
- A shell command is labeled with the `description` Claude gave it. Without one, the label is only the first command's name.

For a web address, `hostOf` keeps the host and drops everything else: no login, no password, no path, no query. A password written in a link, such as `user:pa/ss@host`, is read as the host `host`. The label is also cleaned of control characters and cut to 120 characters (`clean`).

A shell command goes to a station by what it runs. The code looks through wrappers (`bash -c "…"`, `eval`, `find -exec`, `docker exec`), and then:

1. A network command (`curl`, `gh`, `ssh`, `git push`...) goes to `Red`.
2. A line made only of file commands (`cat`, `grep`, `ls`, `rm`...) goes to `Archivos`.
3. Anything else goes to `Terminal`.

PowerShell has its own word lists, because its commands have other names.

### The operations the hub receives

The mod turns each event into a **board operation** and posts it to the hub as `POST /sessions/<id>/events`. The README lists them: `begin`, `finish`, `background`, `settle`, `skill`, `clear-faults`, `agent-done`, `turn-end` and `reset`. A few examples from `hooks/map/feed.ts`:

- A tool call opens an entry with `begin`. When its answer comes back the entry closes with `finish` as `ok`, `err` or `block`.
- A call that started a background task (its answer carries a task id) stays open under `background`. When the task's notification arrives, `settle` closes it. A notification is never counted as a message of yours.
- A new message of yours sends `clear-faults`, so what went wrong on the way to the last answer is forgotten, then `begin` on `Tú` with `mensaje nuevo`.
- A finished turn writes `respuesta lista` on `Tú`, or `turno interrumpido` as an error when it was stopped, and sends `turn-end`. Calls that never reported back close, and so do background tasks that are an hour old.
- A model step writes `<model> · paso <n>`, and a change of model shows as a switch such as `opus 5.5 → sonnet 5.5`. When a step ends, the mod reads the context's percentage from the session's usage and sends it with `finish`: that is the ring.
- A hook that refused a call writes `detuvo <tool>` ("stopped <tool>") on `Hooks` as a block. A hook that asked writes `pidió permiso: <tool>`. A hook that took 400 ms or more writes `comprobación antes de <tool>` ("check before <tool>"). The refusal's own words stay back, because they may repeat the whole command.

The operations go through a queue that sends one at a time, so a quick tool's `finish` never reaches the hub before its `begin`. At most 200 wait. The code states one more rule: the feed "never waits on the hub or alters an input, a result or a decision". The map never holds a tool up.

### What the hub keeps and what the window draws

The hub keeps only the board's own fields (`tool`, `id`, `station`, `label`, `from`, `status`, `agentId`, `task`, `mark`, `uncounted`, `model`, `step`, `context`), and drops each one that is malformed. It holds the newest 2000 events in memory only. The window reads them every second and applies them with `app/renderer/map/board.js`, one board per session. The board keeps the newest 80 entries, up to 16 more for background tasks still running, and 12 subagents, and it closes a background task after an hour. The drawing is a plain SVG string. A test pins that a label never becomes markup.

If the hub restarts, it numbers its events from 1 again, and the window starts the boards over. A new or reloaded session sends `reset` first.

### Credit

The map is a port of [lot-map](https://github.com/alexeyw/lot-map), MIT, Copyright (c) 2026 Aleksei Volodin. The notice travels with the code in `hooks/map/LICENSE-lot-map.txt` and `app/renderer/map/LICENSE-lot-map.txt`, and the files that carry its code say so in their headers. If you reuse the idea, keep that notice.

## Build it with Claude

Ask Claude for the one idea that matters: classify in the session, send only a station and a label. Do not ask for "a live view of the session" in general, or it may send the tool's input to the window and filter it there.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code plugin `my-map`, add a function `classify(tool, input)` that returns `{ station, label }` for a tool call, with stations `you`, `files`, `shell`, `web` and `agents`. Read, Edit and Write go to `files` and the label is the last two parts of the path. Bash goes to `shell` and the label is the `description` it was given, else the first word of the command; a command that starts with `curl` or `gh` goes to `web`. WebFetch goes to `web` and the label is only the host, never a login, path or query. Any MCP tool goes to `web` with only its name. Then, in a `tool.call` hook, post `{ kind: 'begin', id, station, label }` to my local server without awaiting it, and `{ kind: 'finish', id, status }` when the call answers. Before writing anything, check the `plugin-authoring` skill for the exact hook API; do not invent calls. Write tests that prove a label never contains the command text, a password in a URL, or a search pattern.

### What to check in Claude's answer

1. The classification runs in the hook, in the session. The server receives `station` and `label`, never `input`.
2. A label from a path is the file name or its last two parts, not the full path.
3. A URL label is the host only. Try `https://user@example.com/a?q=1` and read the result.
4. A shell label comes from the `description`, not from the command text.
5. The post is not awaited: a slow or dead server cannot delay a tool call. Check that `begin` and `finish` go through one queue so `finish` never overtakes `begin`.
6. The hook returns the call unchanged. The map must never alter an input, a result or a decision.

If a check fails, say what you see: "the label of a Bash call shows the whole command".

### How the author asked for it

This one is recorded. `docs/project/PROJECT.md` in narsil-mastermind keeps the idea that describes the window, with its id `dzdprx`:

> "Ventana del concepto: al centro el mapa mental de narsil-check con toda su funcionalidad; alrededor Brief, Files, Ideas, Plan, Next steps y Warnings; un cuadro de imagen conceptual o diagrama de flujo según el tipo de proyecto; y el chat con su cuadro de texto como en la app."

In English: concept window: in the centre, narsil-check's mind map with all its functionality; around it Brief, Files, Ideas, Plan, Next steps and Warnings; a concept image or flow diagram depending on the project type; and the chat with its text box as in the app.

The plan step that follows from it, step 4 in the same file:

> "Ventana Electron con el diseño del concepto: mapa mental portado de narsil-check al centro; paneles Brief, Files, Ideas, Plan, Next steps, Warnings y Concepto/diagrama alrededor; chat abajo."

In English: Electron window with the concept's design: mind map ported from narsil-check in the centre; Brief, Files, Ideas, Plan, Next steps, Warnings and Concept/diagram panels around it; chat below.

`odd/tasks/window.md` records that the owner started this step with the message `"Paso 4"` ("Step 4"). Its spec S4 is written by the agent, not the author. It says the map keeps its full behavior "with the classification run inside the mod: the hub receives the station and the safe label only, never a command, a file's contents, a pattern, a query or a full URL". That is the decision this guide explains.

#### Reconstruction from the commit history

From `git log -- hooks/map app/renderer/map` in narsil-mastermind, all on 2026-12-03:

- `33248a6` "feat(mod): classify the work in the session and send the mind map's board operations". The classification and the feed.
- `008f509` "feat(window): port narsil-check's mind map drawing and board". The drawing in the window.
- `ee6a73e` "feat(window): lay out the concept around the live map and chat". The layout around it.

## Reference code

These are short excerpts quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT), whose map is a port of lot-map (MIT). Your own version may differ and still be right.

From `hooks/map/classify.ts`, the cases that decide a station and a label:

```ts
    case 'WebFetch':
      return { station: 'web', label: hostOf(str(input.url)) }
    case 'WebSearch':
      return { station: 'web', label: t.webSearch }
    case 'Agent':
      return { station: 'agents', label: str(input.description) || t.subagent }
```

From the same file, the shell label, and the fallback for any tool it does not know:

```ts
const label = description.trim() || base(lines[0]?.[0] ?? 'shell')
```

```ts
if (mcp === null) return { station: 'shell', label: tool }
```

From `hooks/map/feed.ts`, the queue that keeps the operations in order:

```ts
const PENDING_MAX = 200
const pending: MapOp[] = []
```

```ts
function post($: EngineInterface, op: MapOp): void {
  if (!target) return
  pending.push(op)
  if (pending.length > PENDING_MAX) pending.shift()
  if (!isDraining) void drain($).catch(() => undefined)
}
```

## Common mistakes and how to test it

These come from the code and its tests:

- **Sending the input and filtering later.** Once a command reaches the hub, it can be logged or read by anything that reads the hub. Classify where the text lives.
- **A URL label that keeps the path.** A path can hold a token. Keep the host only, and read it by the rule that a password may contain `/`, `?` or `#`.
- **Labeling a command with its text.** Use the description Claude gave it, or the command's name.
- **Trusting a hook's refusal text.** It may repeat the command. The map writes only `detuvo <tool>`.
- **Awaiting the post.** A map that waits on the hub slows every tool.
- **Letting `finish` overtake `begin`.** Send from one queue, one at a time.
- **Forgetting to start over.** A reloaded session or a restarted hub sends `reset`, or the old entries stay.

To test, `claude plugin test .` runs `hooks/map/classify.test.ts`. "every kind of call lands on its station" checks the routing, "a command behind a wrapper or inside another is the command it runs" the wrappers, and "labels never carry what was written, searched or a password" the privacy rule. In `hooks/register.test.tsx`, "your message and the answer show on the map and in the chat" and "a call a settings hook refused shows the hook stopping it, and closes as blocked" check the feed. Then open a session with the plugin, ask Claude to read a file and run `ls`, and watch the entries appear on `Archivos`.

## Going further

- The window's side of the story is in [the window](/en/mods/mastermind/the-window/). The hub that carries the operations is in [the hub](/en/mods/mastermind/the-hub/).
- The map is only the top of the window's centre. The chat below it is in [chat and prompts](/en/mods/mastermind/chat-and-prompts/).
- The same window also lists the known vulnerabilities of the folder you are looking at: [vulnerabilities](/en/mods/mastermind/vulnerabilities/).
- Name your own memory servers in `MapSetup` and the `Memoria` station stops being empty. The setup type exists in `hooks/map/stations.ts`, but the mod ships it with every list empty.

---
title: What Narsil Mastermind is
description: "The three parts of Narsil Mastermind (the mod, the hub and the window), how to install it, and which of the author's earlier mods it replaces."
route: mastermind
order: 1
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: .claude-plugin/marketplace.json
  - repo: mastermind
    path: hooks/hooks.json
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/retire-boss-idea.md
---

## What it does

Narsil Mastermind is a voice assistant for Claude Code, for one person on Windows. The README's first lines say what it is for: from one window it orchestrates work across repositories, facilitates projects, and approves permissions and answers Claude's questions by voice. All the work still happens in Claude Code, on your Claude subscription. Mastermind adds no model of its own for the work and asks for no Anthropic API key.

It has three parts, and the README's layout table names where each one lives:

| Part       | Where                       | What it does                                                                                                                     |
| ---------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| The mod    | `.claude-plugin/`, `hooks/` | Runs inside each Claude Code session and reports it, waits for your decision on permissions and questions, submits what you say. |
| The hub    | `hub/server.mjs`            | One local server per computer, on `127.0.0.1` only. The mods report to it and the window reads from it.                          |
| The window | `app/`                      | An Electron app: the live mind map, the panels, the chat, a card for each permission or question, and the voice.                 |

The next guides take them one by one: [the hub](/en/mods/mastermind/the-hub/), [session reports](/en/mods/mastermind/session-reports/) (what the mod sends) and [the window](/en/mods/mastermind/the-window/). The rest of the path covers the features that sit on top: the [mind map](/en/mods/mastermind/mind-map/), the [chat](/en/mods/mastermind/chat-and-prompts/), [permissions and questions](/en/mods/mastermind/permissions-and-questions/), the voice ([the ear](/en/mods/mastermind/the-ear/), [dictation](/en/mods/mastermind/dictation/), [reading aloud](/en/mods/mastermind/reading-aloud/), [approving by voice](/en/mods/mastermind/approving-by-voice/)), [projects](/en/mods/mastermind/projects/), the [orchestrator](/en/mods/mastermind/orchestrator/), [plan and warnings](/en/mods/mastermind/plan-and-warnings/), [vulnerabilities](/en/mods/mastermind/vulnerabilities/), [Narsil's levels and mood](/en/mods/mastermind/narsil-levels-and-mood/) and [keys and privacy](/en/mods/mastermind/keys-and-privacy/).

### What it replaces

Mastermind now carries the features of the author's earlier mods, which are retired. The orchestrator's rules (`/orquestar`) and the project facilitator (`/idea`) are in the [orchestrator](/en/mods/mastermind/orchestrator/) and [projects](/en/mods/mastermind/projects/) guides. The mind map, the vulnerabilities, Narsil's levels, the conversations list and the voice's listener are in the [mind map](/en/mods/mastermind/mind-map/), [vulnerabilities](/en/mods/mastermind/vulnerabilities/), [Narsil's levels and mood](/en/mods/mastermind/narsil-levels-and-mood/) and [the ear](/en/mods/mastermind/the-ear/) guides.

If an older mod that also offers `/idea` and `project_mode` is still installed beside Mastermind, both answer the same commands. Uninstall it.

## How it works inside

### One session, one mod, one hub

Every Claude Code conversation loads the mod. The mod does not draw anything. It sends the hub what happens in its session and applies what the hub hands back. The window never talks to Claude Code at all; it talks to the hub. That split is the whole design:

```text
Claude Code session ──(mod)──▶ hub on 127.0.0.1 ◀── window (Electron)
   many of them                one per computer          one
```

Because the hub is one process per computer, one window can show every conversation at once, and a conversation keeps working when the window is closed.

### What the mod does in every session

The README lists it, and the headings are worth reading as a feature map. Each session:

- starts the hub if it is not up, and reports the session every 5 seconds;
- turns each tool call into an operation on the session's mind map;
- feeds the chat with your messages and Claude's answers;
- waits for your yes or no on permissions and questions while the window is open;
- submits the prompts you dictate, as if you had typed them;
- reports what the Warnings panel reads: usage limits, the report status, pull request checks.

### Install

The README gives one line, to run in Claude Code, on Windows, with Node.js installed:

```text
/plugin install narsil-mastermind --marketplace davshn/narsil-mastermind
```

That gives you the mod and the hub. The window is a separate step: it needs Electron, node-pty and xterm.js installed once beside the mod, then started.

```text
cd app
npm install
npm start
```

The README adds that if npm leaves Electron's binary out, `node node_modules/electron/install.js` fetches it. A conversation of the Claude app opens the window by itself when Electron is installed beside the mod; the [window guide](/en/mods/mastermind/the-window/) says when. To check the install, type `/mastermind` in a session: it answers whether the hub is up.

### Windows only

The mod starts the hub through PowerShell, the window reads the screen the Claude app is on with a PowerShell script, and the voice uses Windows' speech recognizer. The code checks for it: `hooks/hub.ts` returns without starting anything unless the environment's `OS` is `Windows_NT`. The project brief says the same in its own words, as "Solo yo, en mi PC con Windows" ("Only me, on my Windows PC").

### Who decides what

The README and the brief state the rules that shape what you will see in the other guides:

- Aprobar por voz "exige una palabra de confirmación distinta y leer en voz alta qué se aprueba": approving by voice needs a distinct confirmation word and the app reading aloud what is being approved.
- The hub is local, and it refuses every request without its token.
- The orchestrator never pushes, opens a pull request or merges without you.

## Build it with Claude

The useful exercise for this first guide is the skeleton: a Claude Code plugin that loads in every session. Ask Claude for the smallest version of the mod, and read the answer against Mastermind's own manifest files.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> Create a Claude Code plugin called `my-assistant` in the folder `E:\Projects\my-assistant`. It needs `.claude-plugin/plugin.json` (name, version, description, author, MIT license), a `.claude-plugin/marketplace.json` that lists the plugin with `"source": "./"`, and a `hooks/hooks.json` that loads one module, `./register.tsx`. The module registers a slash command `/my-assistant` that answers one line of text. Before writing anything, check the `plugin-authoring` skill for the exact hook and command API; do not invent calls. Then show me how to install it from the local marketplace and how to run its test with `claude plugin test .`.

### What to check in Claude's answer

1. The plugin manifest and the marketplace file are two separate files, and the marketplace entry points at the plugin folder with `"source": "./"`.
2. `hooks/hooks.json` lists modules under a `modules` key and the command is registered in `session.start`, not at import time.
3. The slash command's answer comes back as `{ text }`, the way Mastermind's `/mastermind` does it.
4. Nothing needs a network, a key or a server for this first version.
5. The install command names a marketplace, as in `--marketplace owner/repo`, and Claude does not make up flags.

If something is off, say what you saw: "the command shows up twice in the list", and let Claude trace it.

### How the author asked for it

This one is recorded. `docs/project/PROJECT.md` in narsil-mastermind holds the project brief the author wrote with the facilitator. The problem:

> "El trabajo está repartido en tres piezas: narsil-boss orquesta desde una conversación de texto, narsil-idea facilita proyectos desde otro mod, y la voz depende de que la app de Claude esté al frente. No puedo dirigir varias conversaciones ni aprobar permisos sin tocar el mouse."

In English: the work is split across three pieces: narsil-boss orchestrates from a text conversation, narsil-idea facilitates projects from another mod, and the voice depends on the Claude app being in front. I cannot direct several conversations or approve permissions without touching the mouse.

And the goal:

> "Una sola app de escritorio de asistente de voz que reemplaza a narsil-boss y a narsil-idea: orquesta con las reglas de narsil-boss (...), facilita proyectos con las acciones de narsil-idea (...), escucha siempre, aprueba por voz los permisos y responde las preguntas de Claude. Todo el trabajo sigue ocurriendo en Claude Code con mi suscripción."

In English: a single desktop voice-assistant app that replaces narsil-boss and narsil-idea: it orchestrates with narsil-boss's rules, facilitates projects with narsil-idea's actions, always listens, approves permissions by voice and answers Claude's questions. All the work still happens in Claude Code, on my subscription. The ellipses mark parenthetical lists left out here.

The brief's plan has ten numbered steps, from step 1, "Repo y esqueleto: repo narsil-mastermind con tres partes: el mod, el hub y la app Electron" (the repository and its skeleton: the mod, the hub and the Electron app), to the last step, which retires the earlier mods.

#### Reconstruction from the commit history

The first commits (2026-12-03) show the skeleton going in as the brief describes it: `9e8e71c` "chore: initial commit", `a49e294` "feat: add mod, hub and window skeleton", and `9515e24` "chore: add MIT license". The hub, the mod and the window arrive as separate pull requests after that.

## Reference code

These are the real manifests, quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

`.claude-plugin/plugin.json`:

```json
{
  "name": "narsil-mastermind",
  "version": "0.1.0",
  "description": "A voice assistant for Claude Code: orchestrates sessions, facilitates projects and approves by voice from one window",
  "author": { "name": "Davshn" },
  "license": "MIT",
  "types": "./types/index.d.ts"
}
```

`.claude-plugin/marketplace.json`:

```json
{
  "name": "narsil-mastermind",
  "description": "Narsil Mastermind, a voice assistant for Claude Code",
  "owner": { "name": "Davshn" },
  "plugins": [{ "name": "narsil-mastermind", "source": "./" }]
}
```

`hooks/hooks.json`:

```json
{ "modules": ["./register.tsx"] }
```

Everything the mod does hangs off that one module, `hooks/register.tsx`, which in turn registers the project facilitator, the orchestrator and Claude's own warnings. The `types` entry points at a local `types/index.d.ts`, so an editor knows the engine's API while you write hooks.

## Common mistakes and how to test it

- **Expecting the window after the install line.** The install line gives the mod and the hub. The window needs `npm install` and `npm start` in `app/` once, unless a conversation of the Claude app opens it for you.
- **Running on another system.** The hub and window start through PowerShell; on anything but Windows the mod does not start them.
- **Installing the old mods beside it and keeping both.** If an older mod that also offers `/idea` and `project_mode` is still installed, both answer them. Uninstall one.
- **Thinking the window is where the work happens.** It is not. Closing it does not stop a session; it only means permissions and questions go back to Claude Code's usual prompt.

To test: in a Claude Code session type `/mastermind`. With the hub up it answers "Narsil Mastermind: the hub is up at 127.0.0.1:47290." When it is down it says it starts again at the next beat. The mod's own tests run with `claude plugin test .` in the repository.

## Going further

- Read `docs/project/PROJECT.md` end to end. It is a worked example of a project record: brief, ideas with their status (done, dropped, open), plan and next steps.
- The next guide, [the hub](/en/mods/mastermind/the-hub/), explains the process everything else talks to: its port, its token and why it refuses most requests.

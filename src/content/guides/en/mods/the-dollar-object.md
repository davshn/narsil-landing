---
title: The $ object
description: The areas of the engine interface every hook receives, with their real signatures and where Narsil Mastermind uses each one.
route: mods
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/window.ts
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: types/index.d.ts
---

## What it does

Every hook receives `$`, the engine interface. A mod has no Node and no browser, so `$` is its only way to reach the outside: the screen, its saved data, the clock, the network, processes, files, the session, the model, tools and commands.

This guide is a map of `$`. It shows which area does what, so you can ask Claude for the right thing and recognize a call that does not exist. Each method appears with its signature as Claude Code 2.1.332 declares it, and with the place where Narsil Mastermind uses it.

`$` has more than what is here (themes, settings, agents, telemetry and others). The declaration file, `claude-code.d.ts`, documents every noun and method with its doc comment and an example.

## How it works inside

Each method on `$` is a call through the host: it is raised as an event, so other plugins' hooks can see it, rewrite it or refuse it, and almost every method returns a promise. Types come from the `claude-code` module:

```ts
import type { EngineInterface } from 'claude-code'
```

A helper that takes `$: EngineInterface` can use the same calls as a hook.

| Area        | What it is for                                                                          | Used in Narsil Mastermind                                             |
| ----------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `$.ui`      | Toasts, notifications, log lines, the status line, panes, the clipboard, element tables | not used by Narsil Mastermind                                         |
| `$.store`   | JSON data kept between sessions                                                         | `hooks/hub.ts`, `hooks/register.tsx`                                  |
| `$.state`   | Named values for the session, read while drawing                                        | through `atom`, `read`, `update`: `hooks/work/register.ts` and others |
| `$.clock`   | The time and timers                                                                     | `hooks/register.tsx`, `hooks/hub.ts`                                  |
| `$.process` | Commands on the host                                                                    | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`               |
| `$.http`    | Network requests through the host                                                       | `hooks/hub.ts`                                                        |
| `$.fs`      | Files                                                                                   | `hooks/idea/register.ts`, `hooks/window.ts`                           |
| `$.session` | The session's directory, id, usage and surfaces                                         | `hooks/register.tsx`, `hooks/idea/register.ts`                        |
| `$.model`   | One-off completions                                                                     | `hooks/register.tsx`, `hooks/suggest.ts`                              |
| `$.tool`    | Tools the model can call                                                                | `hooks/work/register.ts`, `hooks/boss/register.ts` and others         |
| `$.command` | Slash commands                                                                          | `hooks/register.tsx`                                                  |
| `$.mcp`     | Calling a connected MCP server's tools                                                  | not used by Narsil Mastermind                                         |
| `$.prompt`  | The prompt box and submitting prompts                                                   | `hooks/register.tsx`, `hooks/idea/register.ts`                        |
| `$.audio`   | Speech and sound                                                                        | not used by Narsil Mastermind                                         |
| `$.env`     | Environment variables                                                                   | `hooks/hub.ts`, `hooks/window.ts`, `hooks/register.tsx`               |
| `$.plugin`  | The plugin's own name and folder                                                        | `hooks/hub.ts`, `hooks/window.ts`                                     |

## Build it with Claude

You do not need to learn `$` by heart. What helps is knowing which area does what, so you can describe your idea in those terms and spot a call that does not exist. A good way to work is to ask Claude for a plan before the code:

> Using the plugin-authoring skill, I want my Claude Code mod `greeter` to count how many sessions I have started, keep that number between sessions, show it in a toast when a session starts, and answer a `/greeter` command with the same number. First tell me which areas of `$` you would use for each part and why. Then write the code, checking every call against `claude-code.d.ts`.

The plan step matters. If Claude says it will keep the number in `$.state`, you already know something is wrong: `$.state` ends with the session, and `$.store` is the one that lasts. Catching that in one sentence is cheaper than finding it later in the code.

When Claude writes the code, check:

1. Every `$` call appears in the table above or in `claude-code.d.ts`. If you cannot find a call, ask Claude where it is declared.
2. The number is read and written with `$.store.get` and `$.store.set`.
3. The command is registered with `$.command.register` in `session.start` and answered in a `command.run` hook.
4. Calls that can fail have a `.catch`, or their result is checked (`isSent`, `isAnswered` and the like).

## Understand each area, with examples

Each area below has a few lines written the way Claude would write them, and what each method returns. You do not need to memorize them: use them to recognize what Claude writes and to ask for the right thing.

### $.ui: what the person sees

```ts
$.ui.toast('Saved 3 notes')
$.ui.log('greeter: cache warmed', { to: 'debug' })
$.ui.status('greeter: 2 tool calls')
$.ui.status(undefined)

const sent = await $.ui.notify('Tests passed', { title: 'greeter' })
if (!sent.isSent) $.ui.log(`no notification: ${sent.reason}`)

const opened = await $.ui.open({ id: 'notes', title: 'Notes' })
if (!opened.isPlaced) $.ui.log(`pane waits: ${opened.reason}`)
```

- `toast(text, options?)` shows a small box for a few seconds (`timeoutMs`, default 4000). It does not touch the transcript or the model.
- `log(text, options?)` appends a dim line to the transcript that the model does not read, or with `{ to: 'debug' }` writes to the debug log only.
- `status(text | undefined)` pins one line for this plugin under the prompt; `undefined` removes it.
- `notify(text, options?)` raises a native notification through the person's own channel and resolves `{ isSent: true, channel }` or `{ isSent: false, reason }`.
- `open(pane)` opens a pane the plugin then draws with a `ui.render` hook on `{ component: 'Pane' }`. It resolves `{ isPlaced: true }` or `{ isPlaced: false, reason }`.
- `copy({ text, surface })` puts text on the clipboard of the surface named, and resolves `{ isCopied: true }` or `{ isCopied: false, reason }`. A press handler passes `e.surface`.
- `resolve(e)` returns the element table (`Box`, `Text`, `Button` and others) for the surface a `ui.render` hook draws on. The guide "Surfaces" covers it.

Narsil Mastermind does not call `$.ui` at all: it shows its interface in its own Electron window, not in Claude Code's surfaces (see "Surfaces"). Every example in this section follows the declaration file's examples.

### $.store: data across sessions

```ts
const runs = Number((await $.store.get('runs')) ?? 0) + 1
await $.store.set('runs', runs)

const old = (await $.store.keys()).filter((key) => key.startsWith('day:'))
for (const key of old) await $.store.delete(key)
```

- `get(key)` resolves the value or `undefined`. Its type is `unknown`, so check or cast it.
- `set(key, value)` stores JSON data. A `Date` comes back as its ISO string and an `undefined` field is dropped. It rejects a function, a cycle, or a store over 4 MiB of JSON in total.
- `keys()` resolves every key in insertion order; `delete(key)` removes one.

The store is a JSON file of the plugin's own under the user's Claude Code configuration directory. Narsil Mastermind keeps two things there: the token its hub is signed with, and Narsil's experience points. In `hooks/hub.ts`, `hubToken` reads the saved token with `$.store.get('hubToken')` and, when there is none, claims one with `$.store.set('hubToken', id, { ifVersion: 0 })` so two sessions starting at once end with the same token; `set` resolves `{ isSet }`, and `ifVersion: 0` writes only while the key is absent. In `hooks/register.tsx`, `session.start` restores the points with `$.store.get`. Narsil Mastermind does not call `$.store.keys()` or `$.store.delete()`.

### $.state: values for drawing

`$.state` holds named values for the session. They survive a hot reload of the mod's code, and a `ui.render` hook that reads one is drawn again when it changes, with no call to `$.ui.invalidate`. Each value is declared in the mod's contract (`types/index.d.ts`) under `PluginState`.

The raw calls take a reference whose `plugin` and `key` are literals:

```ts
const ref = { plugin: 'greeter', key: 'calls' } as const

const held = await $.state.get(ref)
await $.state.set(ref, (held.value ?? 0) + 1, { ifVersion: held.version })
```

`get` resolves `{ value, version }` (`undefined` at version 0 when never written). `set` with `ifVersion` writes only while the value stands at that version. Narsil Mastermind uses the helpers from `claude-code` instead, which do this for you:

```ts
import { atom, read, update } from 'claude-code'

const calls = atom({ plugin: 'greeter', key: 'calls' } as const, 0)

const now = await read($, calls)
await update($, calls, (n) => n + 1)
```

The difference that matters: `$.state` lasts for the session and `$.store` lasts across sessions. To keep a state value after the session ends, write it to `$.store` too. A render hook never writes state (`$.state.set` while drawing is refused); write from a press handler or another event. Narsil Mastermind declares all of its state in `types/index.d.ts` under `PluginState['narsil-mastermind']` (`idea`, `boss`, `work` and `proposals`) and creates each value with `atom` at the top of the file that owns it, for example `hooks/work/register.ts`, with a `shape` option that names the value's layout so a reload can meet values an older version stored.

### $.clock: time and timers

```ts
const startedAt = await $.clock.now()
await $.clock.sleep(500)

const once = $.clock.after(10_000, () => $.ui.toast('Ten seconds in'))
const tick = $.clock.every(2000, () => $.ui.status('still here'))
once.cancel()
tick.cancel()
```

`now()` resolves milliseconds since the epoch. `sleep(ms, options?)` waits, and accepts a `signal`. `after(ms, fn)` and `every(ms, fn)` return a timer with `cancel()`. A hot reload cancels pending timers. Narsil Mastermind starts its first report with `$.clock.after(0, ...)` and a beat every 5 seconds with `$.clock.every(5000, ...)` on `session.start`, and waits for its hub to come up with `$.clock.sleep(250)` in `hooks/hub.ts`.

### $.process, $.http, $.env, $.plugin: the host

```ts
const { exitCode, stdout } = await $.process.run(['git', 'status', '--short'], { timeoutMs: 5000 })
const { ok, status, text } = await $.http.fetch('https://example.com/status')
const home = await $.env.get('HOME')
const script = `${$.plugin.root}/scripts/hello.sh`
```

- `process.run(argv, init?)` runs a command by its argument vector, with no shell, and resolves `{ exitCode, stdout, stderr }` for any exit code. `init` takes `cwd`, `env`, `stdin` and `timeoutMs` (30 s by default).
- `http.fetch(url, init?)` goes through the host and resolves `{ status, ok, headers, text }`. `init` takes `method`, `headers`, `body`, `auth` and `socketPath`.
- `env.get(name)` resolves the variable or `undefined`. The name must be a string literal, so validate can list what the module reads.
- `plugin.root` is the plugin's folder (absolute) and `plugin.name` its manifest name. Both are plain strings, not calls.

Narsil Mastermind reads its repository's state with `gh` and `git` through `$.process.run` in `hooks/register.tsx`, and talks to its local hub (`127.0.0.1`, port 47290) with `$.http.fetch` in `hooks/hub.ts`. It reads `OS` with `$.env.get` before starting the hub, and builds the path of the hub's script from `$.plugin.root`. A process that has to outlive the session is started detached through PowerShell's `Start-Process` with `$.process.run`, because a child of `$.process.spawn` dies with the mod.

### $.fs: files

```ts
const path = `${await $.session.cwd()}/notes.json`
if (await $.fs.exists(path)) {
  const notes = JSON.parse(await $.fs.read(path)) as unknown
  await $.fs.write(path, JSON.stringify(notes, null, 2))
}
const entries = await $.fs.list(await $.session.cwd())
```

`read(path)` resolves the text (or bytes with `{ as: 'bytes' }`) and rejects when the file is missing or over 4 MiB. `write(path, text)` creates the file and its directories. `exists(path)` and `list(path?)` do what they say; each `list` entry has `name`, `kind`, `size`, `mtimeMs` and `isLink`. Narsil Mastermind's project facilitator in `hooks/idea/register.ts` reads and writes the project record `docs/project/project.json` with `$.fs.exists`, `$.fs.read` and `$.fs.write`, in the folder of `$.session.root()`.

### $.session: the session itself

```ts
const cwd = await $.session.cwd()
const id = await $.session.id()
const usage = await $.session.usage()
const inApp = (await $.session.surfaces()).some((s) => s !== 'terminal')
```

`cwd()` is the directory the session runs in, `id()` its id, `usage()` when it began and how full the context window is, and `surfaces()` every surface it draws on. Narsil Mastermind reads `cwd()` and `usage()`, and also `$.session.repo()` (whether the folder is in a repository), `$.session.root()` and `$.session.messages()` (to rebuild its chat after a reload); it does not call `id()` or `surfaces()`, and takes the desktop app's session id from the `CLAUDE_CODE_HOST_SESSION_ID` environment variable.

### $.model: completions

```ts
const reply = await $.model.complete({
  model: 'haiku',
  system: 'Answer in one line.',
  prompt: 'Name a color.',
  maxTokens: 50,
})
const color = reply.isAnswered ? reply.text : `no answer: ${reply.reason}`

const forked = await $.model.fork({ prompt: 'Summarize this session in one sentence.' })
```

`complete` runs one completion with no tools and no history and always resolves a result: `isAnswered` with `text`, or `isAnswered: false` with a `reason`. `fork` runs one tool-less completion over the session's own transcript. Both count toward the session's cost. Narsil Mastermind uses `$.model.complete` with Haiku to guess your next message (`hooks/suggest.ts`) and to write the short summary that is read aloud (`hooks/register.tsx`); it does not call `$.model.fork`.

### $.tool and $.command: what the model and the person can call

```tsx
on('session.start', async ($, e, next) => {
  await $.command.register({
    name: 'notes',
    description: 'Show the notes count',
    argumentHint: 'clear',
  })
  await $.tool.register({
    name: 'add_note',
    description: 'Add a note to the list.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  })
  return next(e)
})

on('command.run', { command: 'notes' }, async ($, e) => {
  const count = Number((await $.store.get('count')) ?? 0)
  return { text: e.args.trim() === 'clear' ? 'Cleared.' : `${count} notes` }
})

on('tool.call', { tool: 'mcp__greeter__add_note' }, async ($, e) => {
  const text = (e as unknown as { text?: unknown }).text
  if (typeof text !== 'string') return { deny: 'A note needs text.' }
  return { result: `Added: ${text}` }
})
```

`command.register` declares `/<name>`; a `command.run` hook on `{ command: '<name>' }` answers it with `{ text }`. `tool.register` declares a tool named `mcp__<plugin>__<name>`; a hook on that name answers it, with `{ result }` or `{ deny }`: the declaration file says to answer from `tool.run`, which stands behind the permission check, while `tool.call` answers ahead of it. Both register from `session.start`. Narsil Mastermind registers its tools this way: `hooks/work/register.ts` registers `set_warnings` with `$.tool.register` and `setWarnings` answers it with `{ result }` or `{ deny }`, from a `tool.run` hook in `hooks/register.tsx`; `hooks/boss/register.ts` registers `orchestrator_mode` the same way. The example above uses `tool.call` only to stay short.

### $.mcp, $.prompt, $.audio

```ts
const result = await $.mcp.call('example-server', 'list_items', { limit: 5 })
await $.prompt.fill({ text: 'Run the tests again' })
await $.prompt.submit({ text: 'List the files changed today' })
await $.audio.speak('Done')
```

- `mcp.call(server, tool, args?)` calls a tool on a connected MCP server with the engine's own connection and resolves `content` blocks and `isError`. Narsil Mastermind does not use `$.mcp`.
- `prompt.fill({ text })` puts text in the prompt box as a draft. Narsil Mastermind does not use it.
- `prompt.submit({ text })` queues a prompt that starts its own turn once the session is idle. Narsil Mastermind uses it to hand the prompts you dictate in its window to the session, and the facilitator's `/idea` command uses it (`hooks/register.tsx`, `hooks/idea/register.ts`).
- `audio.speak(text)` speaks with the platform's synthesizer. Narsil Mastermind does not use it: its voice runs in its own window.

## Common mistakes and how to test it

- **Treating `$.state` as permanent.** It ends with the session. Persist through `$.store`.
- **Writing state while drawing.** `$.state.set` inside a `ui.render` hook is refused. Write from `onPress` or another event.
- **Computed state keys or env names.** `plugin` and `key` in a state reference, and the name passed to `$.env.get`, must be literals in the source.
- **Ignoring the result shapes.** `$.model.complete`, `$.ui.notify`, `$.ui.open` and `$.ui.copy` resolve a result that says whether it worked instead of rejecting. Check `isAnswered`, `isSent`, `isPlaced` or `isCopied`.
- **Forgetting that calls can fail.** Narsil Mastermind wraps optional calls in `.catch(() => undefined)` so one failure does not stop a hook.

`claude plugin validate` lists every `$` call the module makes (`calls: $.state.get, $.ui.toast, ...`), the state keys it reads and writes, and the env names it uses. Type-checking against the declaration file catches a wrong method name or argument before a session loads the mod.

## Going further

- Narsil Mastermind `hooks/register.tsx`: `session.start` uses `$.command.register`, `$.store.get`, `$.clock.after` and `$.clock.every`, and starts each part with a function that registers its tools.
- `hooks/hub.ts`: `$.store.get` and `$.store.set` with `ifVersion`, `$.http.fetch`, `$.process.run` and `$.env.get` in one place.
- `hooks/work/register.ts`: `$.tool.register`, `atom`, `read` and `update`, and the `{ result }` and `{ deny }` answers of `setWarnings`.
- `types/index.d.ts`: the `PluginState` declarations behind every `atom`.

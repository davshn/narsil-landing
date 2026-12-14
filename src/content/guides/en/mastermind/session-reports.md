---
title: Session reports
description: 'What each Claude Code session tells the hub, how often, how its status is worked out from the turns, and why only short labels ever leave the session.'
route: mastermind
order: 3
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/map/classify.ts
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: app/renderer/app.js
---

## What it does

Every Claude Code conversation that has the mod reports itself to the [hub](/en/mods/mastermind/the-hub/). The report is what makes the conversation appear in the window's list, with a state, a name, how full its context is and what it is waiting for. Without it the window would have nothing to show.

A report says, in short: who this session is, where it runs, whether it is working, done, waiting for you, idle or in error, and, when they are known, the extra facts the Warnings panel reads (usage limits, pull request checks, a branch that is behind, the plan's steps).

The README gives the rhythm: the mod "reports the session every 5 seconds and at each turn's start and end". The states are `working` during a turn, then `done`, `error` or `idle`, and `waiting` while it waits for you. A subagent's turn does not count.

You see the result in the window as the state word on each conversation row. The words are in Spanish, as in the window: TRABAJANDO ("working"), TE NECESITA ("needs you"), TERMINADA ("finished"), PARADA ("stopped") and ERROR.

## How it works inside

### The report itself

`report` in `hooks/register.tsx` builds one object and posts it to `POST /sessions` on the hub. The core of it is:

```ts
const body = {
  sessionId,
  cwd,
  title,
  status: status(),
  mood,
  ...(xp > 0 ? { xp: progressOf(xp) } : {}),
  ...(await warningsFields($)),
}
```

- `sessionId` is the conversation's id in the Claude desktop app, read from the environment variable `CLAUDE_CODE_HOST_SESSION_ID`. The code accepts only `local_` followed by up to 64 letters, digits or dashes. Outside the app there is no such id, so the session does not report and does not appear in the window.
- `cwd` is the folder it runs in, and `title` is that folder's last name. The mod reads the folder again at every beat, since the app starts a conversation in a spare session and then moves it to the project.
- `status` is one of `error`, `waiting`, `working`, `done`, `idle`.
- `mood` and `xp` are Narsil's; the [levels and mood guide](/en/mods/mastermind/narsil-levels-and-mood/) covers them.
- `warningsFields` adds what is known: `role` (`orchestrator`), the model and effort of the last step, usage `limits`, `context`, `cache`, the last `report` status, `paused`, `running`, a `suggestion`, an `approval` the Claude app waits on, `ci`, `branch`, `prs`, the plan's `steps`, and Claude's own `notes`. Each is left out when unknown.

The hub does not trust the body. Each optional field passes through a check in `hub/registry.mjs` (`SESSION_FIELDS`): a field of the wrong shape is dropped and the session is kept. A bad `status` or a bad session id is refused with `400`.

### How the status is worked out

Not from the engine. The mod's own notes in `odd/tasks/mod-bridge.md` explain why: "a test cannot raise `session.state` (only the engine does), so the status comes from `turn.start`, `turn.complete` and the mod's own asks". The function is short:

```ts
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

Read it in order:

1. **Waiting wins.** While a permission or a question of this session is open in the hub, the session is `waiting`, whatever else is true.
2. **Working** while a turn runs. Also after an answer that left background work running, until a turn ends without any.
3. Otherwise what the last turn came to: `outcome`. At `turn.complete` it becomes `done` for an answer, `idle` for an aborted turn and `error` for anything else.

A subagent's turn ends inside the session's own, so `turn.complete` returns early for it and changes nothing. The test "a subagent's turn does not change the session's status" pins that.

### The beat

`BEAT_MS` is 5000. `$.clock.every(BEAT_MS, ...)` starts at `session.start` and, each time, the mod:

1. reads the session's folder again and the model and effort chosen in the window;
2. reports;
3. submits any dictated prompts waiting in the hub (the [chat guide](/en/mods/mastermind/chat-and-prompts/) covers that);
4. applies your approvals of ideas, when there are some;
5. reads the repository (pull requests, branch) in the background, at most every two minutes (`REPO_EVERY_MS`), because `gh` and `git ls-remote` ask GitHub.

Between beats, a report also goes out at once when something changes: a turn starts or ends, Narsil's mood changes, or Claude calls `set_warnings`. The comment on `setMood` says "the same one again sends nothing, so streaming text reports once".

### When the hub does not know you

If the post fails, the mod calls `ensureHub` and posts again. The hub answers `201` the first time it hears of a session and `204` after. A `201` after the session was already known means the hub restarted, or the window removed the session. In both cases the mod rebuilds the chat from the conversation's own messages (`$.session.messages`), the newest 200 of them, so the chat survives a hub restart.

A session silent for an hour is dropped by the hub, and the window can also remove one itself. A removed session reappears at its next report.

### The STATUS line

The working agreement and report format the mod puts in a session's system prompt (every conversation gets them; the orchestrator gets its own rules) ask Claude to start a report with a `STATUS:` line. The mod reads it from the answer with one regular expression, in `hooks/boss/register.ts`:

```ts
const REPORT_STATUS = /^\s*STATUS:\s*(plan|working|needs-decision|blocked|done)\b/m
```

It only looks at the first 400 characters of the answer (`reportStatus` slices them). The value goes with the next report as `report`, until your next message. That is how the Warnings panel can show "a session waiting on a decision, or blocked". The hub accepts only those five words.

### What leaves the session, and what does not

This is the privacy rule, and the README states it plainly for the mind map: "the hub gets a station and a short label (a file's name, the description Claude gave a command or an agent, a web address's host), never a command, a file's contents, a search pattern or a query; an MCP tool shows its name only".

The same care applies to the plan: "Only the steps' own short texts leave the session, never a subagent's or a session's brief". The repository reads are `gh pr view`, `gh pr list` and `git ls-remote`, "only read: nothing is fetched or changed".

One thing does leave in full: what a permission asks you to approve, because a yes approves all of it. `permissionSummary` in `hooks/label.ts` keeps up to 2,000 characters, and when the text does not fit, it returns nothing and "the native prompt then decides, never a voice that heard part of it". The [permissions guide](/en/mods/mastermind/permissions-and-questions/) goes into that.

## Build it with Claude

The exercise: a session that reports itself to a local server, with a status computed from its own turns.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code mod, add `hooks/report.ts` that reports the session to a local server at `http://127.0.0.1:47291/sessions` with `$.http.fetch`. Keep four module variables: `isTurnRunning`, `openAsks`, `outcome` (`'done' | 'error' | 'idle'`, starting at `'idle'`) and the session id read from `$.env.get('CLAUDE_CODE_HOST_SESSION_ID')`. Write `status()`: `waiting` if `openAsks > 0`, `working` if a turn runs, otherwise `outcome`. Update them in `turn.start` and `turn.complete`, ignoring turns where `e.agentId` is set (subagents). Report at `session.start`, at each turn start and end, and every 5 seconds with `$.clock.every`. Never let a failed fetch throw into the session. Check `plugin-authoring` for the hook names and the shape of the events; do not invent them. Write tests with `claude plugin test .` for: the status follows the turns, a subagent's turn changes nothing, and a hub that is down never breaks the turn.

### What to check in Claude's answer

1. `status()` is a pure function of three variables, with the order waiting, working, outcome.
2. Subagent turns are ignored in both hooks, by checking `e.agentId`.
3. Every call to the server is wrapped so that a down server resolves to "not ok", never to a rejection.
4. The report body carries a folder name and a state, not command text or file contents.
5. The session id is validated before it is used: a pattern like `^local_[A-Za-z0-9-]{1,64}$`.

If a check fails, tell Claude what you see: "the session stays `working` after a subagent ends".

### How the author asked for it

This one is recorded. Step 3 of the plan in `docs/project/PROJECT.md`, the one this guide covers, reads:

> "Mod en cada sesión: reporta al hub el estado, las llamadas a herramientas para el mapa, los permisos y las preguntas; recibe del hub las decisiones de tool.check, las respuestas a AskUserQuestion y los prompts dictados."

In English: a mod in every session: it reports to the hub the state, the tool calls for the map, the permissions and the questions; it receives from the hub the decisions for `tool.check`, the answers to `AskUserQuestion` and the dictated prompts.

The task log `odd/tasks/mod-bridge.md` quotes it as its spec S1 and records the session start as L1: "Vamos con el paso 3" ("Let's go with step 3"). Its spec S3 sets the rule this guide explains: "The mod reports its session (`POST /sessions`) with status `working`, `waiting`, `done`, `error` or `idle`, from `turn.start`, `turn.complete` (subagents' ignored) and its own open asks, plus a heartbeat." That sentence is the agent's reading of the step; the author's recorded words are the step itself.

#### Reconstruction from the commit history

From `git log -- hooks/register.tsx` in narsil-mastermind:

- `63ce87c` (2026-12-03) "feat(mod): start the hub and report the session's status".
- `e8dc4ac` (2026-12-03) "feat(mod): report every tool call to the work map".
- `0c6df2e` (2026-12-04) "feat(hub): report what Warnings reads from every session".
- `c35ec8e` (2026-12-07) "feat: report each session's context fill and prompt cache to the hub".
- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none".

## Reference code

Quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). From `hooks/register.tsx`, the rhythm and the status:

```ts
const BEAT_MS = 5000
...
function status(): Status {
  if (openAsks > 0) return 'waiting'
  if (isTurnRunning || (outcome === 'done' && background > 0)) return 'working'
  return outcome
}
```

From `turn.complete` in the same file, how a finished turn sets the outcome and picks up the STATUS line:

```ts
    outcome = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'idle' : 'error'
    ...
    lastReport = e.isAborted ? undefined : reportStatus(e.answer)
```

From `hub/registry.mjs`, a few of the fields the hub accepts and how it limits them:

```js
const STATUSES = new Set(['error', 'waiting', 'working', 'done', 'idle'])
// What comes first in the list: an error, then what needs you, then what works.
const PRIORITY = { error: 0, waiting: 1, working: 2, done: 3, idle: 4 }
// A session silent this long is dropped: long enough for one the app put to sleep.
const SESSION_FORGET_MS = 60 * 60_000
```

## Common mistakes and how to test it

- **Taking the status from a single source.** Waiting depends on the asks, working on the turns and the background work, and done or error on the last turn. Combine them in one function.
- **Letting a subagent's turn end the session's turn.** Both hooks must look at `agentId`.
- **Reporting only on the beat.** A turn that starts and ends between two beats would never show. Report at the turn's edges as well.
- **Letting a failed report break the turn.** Every report is `.catch(() => undefined)`.
- **Sending the whole thing.** A report that carried commands or file contents would put them in a server that other local programs can try to reach. Send a station and a short label.

To test, the mod's tests cover each rule with the test kit: "a new session reports itself to the hub as idle, with the stored token", "the status follows the turns: working, then done, error or idle", "a subagent's turn does not change the session's status", "an answer that leaves background work running keeps the session working until a turn ends without any" and "the session beats every 5 seconds". On the hub side, "a session reports itself and the list puts what needs you first" and "a malformed Warnings field is dropped and the session kept". Run them with `claude plugin test .` and `node --test --test-timeout=8000 hub/server.test.mjs`.

## Going further

- Compare the `report` object with `SESSION_FIELDS` in `hub/registry.mjs` field by field. The hub's limits (up to 12 steps, up to 10 notes, up to 5 usage limits) are part of the contract.
- The [window](/en/mods/mastermind/the-window/) is the other end of these reports: it reads the list once a second (`POLL_MS` in `app/renderer/app.js`) and draws a row for each.
- To see what the mod classifies from a tool call without sending it, read `hooks/map/classify.ts`; the [mind map guide](/en/mods/mastermind/mind-map/) uses it.

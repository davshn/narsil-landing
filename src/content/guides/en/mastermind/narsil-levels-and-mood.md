---
title: Narsil's levels, moods and conversations
description: "How Narsil grows with XP through five stages, acts out each tool with a mood, and how Conversaciones shows each session's state, context, prompt cache and the plan's limits."
route: mastermind
order: 16
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/xp.ts
  - repo: mastermind
    path: hooks/mood.ts
  - repo: mastermind
    path: hooks/usage.ts
  - repo: mastermind
    path: app/renderer/level.js
  - repo: mastermind
    path: app/renderer/limits.js
  - repo: mastermind
    path: app/renderer/conversations.js
  - repo: mastermind
    path: app/renderer/narsil/sprite.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/narsil-moods.md
---

## What it does

Narsil is the sea serpent at the core of the window's mind map (guide [5](/en/mods/mastermind/mind-map/)). She is not decoration. She shows, at a glance, what the conversation you are looking at is doing, and how much work she has seen through. Her levels, her moods and her sprite are part of Mastermind, which counts them in the mod of each session.

**She grows.** Every session earns experience (XP) for the same three things:

| What                          | XP  |
| ----------------------------- | --- |
| A turn that ends in an answer | 10  |
| A test run that passes        | 5   |
| A subagent that finishes      | 3   |

A turn that leaves background work running earns none. Level N needs N × 100 XP: level 1 needs 100 to reach level 2, level 2 needs 200 more, and so on. Her five stages start at levels 1, 5, 10, 20 and 35, which is a total of 0, 1,000, 4,500, 19,000 and 59,500 XP. The XP is kept in the mod's store, shared by every session, so a new conversation does not start from zero. At the top of the window you read, for example, "⭐ Nivel 5 · 100/500 XP" ("Level 5"): the highest any session reports. When she levels up, she celebrates for 6 seconds ("NIVEL 3"), and for 9 when she reaches a new stage ("¡ETAPA 2!").

**She acts out the mood.** Each tool has its own mood, and the sprite plays it: reading when Claude reads, searching for Grep, Glob and the web, writing for Edit and Write, running for Bash, thinking while the model thinks, and so on. When a tool fails she is scared, and when a turn ends with an answer she celebrates.

**The list of conversations.** The right column's **Conversaciones** panel lists every conversation the hub knows (guide [2](/en/mods/mastermind/the-hub/)). Each row says:

- its state in words: `TRABAJANDO` (working), `TE NECESITA` (needs you), `TERMINADA` (finished), `PARADA` (stopped) or `ERROR`;
- its name, which is its repository's, and "orquestadora" for the orchestrator (guide [13](/en/mods/mastermind/orchestrator/));
- how full its context window is, as a bar and a percent, amber from 60 % and red from 85 %, with its tokens on hover ("82k / 200k");
- how long its prompt cache lasts: "🧊 42 min", then "🧊 fría" ("cold").

**The plan's limits** sit at the top, beside the hub's status: "5 h: 19 % · se reinicia 02:10" and "Semanal: 56 % · se reinicia lun, 23:00" ("resets Monday, 23:00"), each as a chip filled as far as it is used, amber at 80 %.

## How it works inside

The modules in `hooks/` are pure functions over plain values. `hooks/register.tsx` owns the store, the events and the clock, and sends the results to the hub with every report. The window checks every number again before it reaches her drawing.

### XP and levels

The whole rule fits in `hooks/xp.ts`. It keeps one key in the store, `xp`, a whole number. `levelOf` walks up the levels:

```ts
export function levelOf(xp: number): Level {
  let level = 1
  let left = Math.max(0, Math.floor(xp))
  while (left >= level * PER_LEVEL) {
    left -= level * PER_LEVEL
    level += 1
  }
  return { level, into: left, needed: level * PER_LEVEL }
}
```

`progressOf(xp)` returns the total, the level, how far into it, how much it needs and the stage. With no XP yet, nothing goes in the report. A stored value from any version is read by `xpOf`, which returns a whole number or zero.

### Which commands count as tests

A passing test run is a `Bash` or `PowerShell` command whose text matches a list, and that did not fail. The list includes Node's own runner: `npm test`, `pnpm test`, `yarn test`, `go test`, `cargo test`, `node --test`, `claude plugin test`, `pytest`, `vitest`, `jest` and others. The check `isTestCommand` is a regular expression with a word boundary around each runner's name, applied to the command's text. The run counts only when the tool did not return an error.

### Moods: one table and one function for the end

`hooks/mood.ts` has twelve moods: `greeting`, `idle`, `thinking`, `talking`, `reading`, `searching`, `writing`, `running`, `asking`, `scared`, `celebrating` and `failed`. A table maps each tool to a mood, and anything unknown is `running`:

```ts
export function toolMood(tool: string): Mood {
  return ASKING_TOOLS.has(tool) ? 'asking' : (MOOD_BY_TOOL[tool] ?? 'running')
}
```

The mod follows the session's events and reports the mood as soon as it changes: `greeting` as the session starts, `thinking` as a turn starts and while the model thinks, `talking` while the main conversation's answer streams, the tool's own mood on each tool call, `asking` for a question, a plan or a permission, and `scared` when a tool fails. The task-list tools change nothing, and neither do other mods' calls. Only the main conversation's calls count, not a subagent's.

The turn's end is a function of its own:

```ts
export function endMood(
  reason: string,
  { isAsked, background }: { isAsked: boolean; background: number },
): Mood {
  if (reason === 'answer') return isAsked ? 'asking' : background > 0 ? 'running' : 'celebrating'
  return reason === 'aborted' ? 'idle' : 'failed'
}
```

An answer celebrates, unless it leaves you a question (`asking`) or background work still runs (`running`). A stopped turn is `idle` and any other end is `failed`. In `register.tsx` the turn's XP is paid only when the mood it ends with is not `running`, which is why a turn with work still running earns none.

### Context and the cache

`hooks/usage.ts` builds the two fields of a row. `contextField` keeps the percent, the tokens and the window size when the last response said them, rounded and capped between 0 and 100. `cacheField` stores when the cache goes cold, as `endsAt`, from the time of the last request of a finished turn. How long it lasts depends on your account:

```ts
export const CACHE_MINUTES_PLAN = 60
export const CACHE_MINUTES_KEY = 5
```

A plan with rate limits is a subscription, so the cache lasts an hour. An API key's lasts five minutes. A working conversation shows no cache, since its turn writes it again. A conversation started before the mod reported its context shows "Contexto: —".

### The sprite and the list in the window

The sprite is `app/renderer/narsil/sprite.js`. It is drawn in a shadow root, apart from the page's styles, and only again when her mood, her stage or a celebration changes, so her animations keep running. She has an animated pose for each state (`hola`, `parada`, `trabajando`, `necesita`, `terminado`, `error`) in the light and the dark theme, five stages of them. Clicks go through her to the map.

`app/renderer/conversations.js` puts each conversation in the place it got when it first came in, so a change of state or of the session shown moves none; a new one goes last, and the window keeps the order when it opens again. The one shown is framed and marked "aquí" ("here"). A click shows that conversation. Its arrow opens it in the Claude app. Its ✕ asks first, then removes it from the list and archives it in the app.

`app/renderer/limits.js` takes each session's limits and keeps, for each kind, the highest reading of the current period. Sessions read the limits a little apart, and a reading of a period that already reset does not stand. `app/renderer/level.js` checks that the XP shape is whole numbers within bounds, and keeps the highest total of any session.

## Build it with Claude

Ask Claude for a small experience system with a pure module. The idea it must get right is that the rules are pure functions and the engine's code only feeds them.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code mod `my-pet`, add experience. Put the rules in a pure module `xp.ts` with no engine imports: 10 XP for a turn that ends with `answer`, 5 for a Bash command that matches a list of test runners and does not fail, and 3 for a subagent that finishes. Level N needs N × 100 XP to reach level N+1; write `levelOf(xp)` returning `{ level, into, needed }` and `stageOf(level)` with five stages that start at levels 1, 5, 10, 20 and 35. Keep the total in the mod's store under one key, `xp`, read it with a function that returns 0 for anything that is not a positive finite number, and add it to the session's report. A turn that ends with background work still running earns nothing. Test `levelOf` at the boundaries (99, 100, 299, 300 XP) and `stageOf` at 4, 5, 34 and 35.

### What to check in Claude's answer

1. `xp.ts` imports nothing from the engine, so a unit test needs no mock.
2. The total is stored in one key and read through a function that rejects values that are not positive finite numbers.
3. `levelOf(100)` is level 2 with 0 into it and `levelOf(299)` is level 2 with 199 into it.
4. The stage changes exactly at levels 5, 10, 20 and 35.
5. Only a Bash result that did not fail counts as a passing test run.

If a check fails, tell Claude what you see: "I reached 100 XP and the bar still says level 1".

### How the author asked for it

This one is recorded. `odd/tasks/narsil-moods.md` in narsil-mastermind keeps the words.

#### Recorded: bring all of her

Spec S1 quotes the author (2026-12-07):

> "deberias traer todo, y actuar de acuerdo a lo que hace la conversacion, con las reglas de narsil pet"

In English: you should bring everything, and act according to what the conversation does, with narsil-pet's rules. When the plan was shown, the author asked for the work to go in another pull request: "en otro pr, el 40 ya lo mergee" (in another PR, I already merged number 40, the one for the levels). The approved plan is in S2 of the same file: the mood rules in each session's mod, sent to the hub only when the mood changes, and the sprite drawn in a shadow root.

The same log (S3) says that a turn that ends with background work still running earns no XP.

#### Reconstruction from the commit history

- `6fb16ab` (2026-12-07) "feat: bring Narsil's levels from narsil-pet to Mastermind". Its message: each session earns XP (10 per answered turn, 5 per passing test run, 3 per finished subagent), keeps it in the mod's store and reports it. The window shows the level and celebrates a new level or stage.
- `3c26ce4` (2026-12-07) "feat: report Narsil's mood under narsil-pet's rules". Each session follows what Claude does and reports the mood as it changes.
- `c35ec8e` and `f03325a` (2026-12-07) report each session's context fill and prompt cache to the hub and list every conversation with its state, context and cache.
- `0cac797` (2026-12-04) "feat(app): show the plan's 5-hour and weekly limits at the top". Its message says for each limit the highest reading of the current period stands.
- `acc1c02` (2026-12-13) "fix(app): check the shape of Narsil's experience before it reaches her drawing". That is why `level.js` checks the numbers again.

## Reference code

These excerpts are quoted as they are from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

From `hooks/xp.ts`, the three gains and the stages:

```ts
export const XP_GAIN = {
  turn: 10,
  tests: 5,
  agent: 3,
} as const

// Narsil grows up in stages: the first level of each, from the hatchling (stage 1) to the grown serpent (stage 5).
export const STAGE_FROM = [1, 5, 10, 20, 35] as const

export function stageOf(level: number): number {
  return STAGE_FROM.filter((from) => level >= from).length || 1
}
```

From `hooks/mood.ts`, the tools whose calls are no work for her:

```ts
// The main conversation's task list: keeping it is no work she acts out.
const QUIET_TOOLS = new Set([
  'TodoWrite',
  'TaskCreate',
  'TaskUpdate',
  'mcp__ccd_turn__update_plan',
  'mcp__ccd_turn__wrap_up',
])
```

From `hooks/usage.ts`, when the cache goes cold:

```ts
export function cacheField(requestAt: number, minutes: number): CacheField {
  return { endsAt: requestAt + minutes * 60_000, minutes }
}
```

From `app/renderer/level.js`, the text at the top of the window:

```js
export const levelText = (xp) => `⭐ Nivel ${xp.level} · ${xp.into}/${xp.needed} XP`
```

## Common mistakes and how to test it

- **Putting the rules in the hook.** XP, levels and moods are pure in `xp.ts` and `mood.ts`. The hook only feeds them.
- **Paying for a turn with work running.** A turn that stops with background tasks still running is not finished. It shows `running` and earns nothing.
- **Letting subagents move her.** Only the main conversation's calls set her mood. A subagent's calls would make her jump around.
- **Counting the app's own task-list calls as work.** They are in the quiet list.
- **Trusting a stored number.** Any version's value passes through `xpOf`. The window checks the shape again before drawing.
- **Mixing the cache's length.** A subscription's cache lasts an hour and an API key's five minutes. A working conversation shows none.
- **Moving rows on every change.** A row keeps the place it got when it first came in.

To test, `claude plugin test .` runs `hooks/xp.test.ts`, `hooks/mood.test.ts` and `hooks/usage.test.ts`. The window's side runs with `node --test --test-timeout=8000 app/test/*.test.mjs`. Try it by hand: ask Claude to read a file and watch her act as `reading`, then run your tests and see the XP grow by 5 when they pass.

## Going further

- The sprite's art comes from `tools/port-narsil-sprite.mjs` and `tools/narsil-loop.mjs`, which turn 8-second videos into small loops. Stages 1 and 2 have the author's own sharper loops.
- Add a sixth gain, for example a merged pull request, and decide where its event comes from.
- Compare the context bar with the context ring on the mind map (guide [5](/en/mods/mastermind/mind-map/)): which of the two should warn you first?
- Guide [17](/en/mods/mastermind/keys-and-privacy/) closes the path with the keys and what leaves your computer.

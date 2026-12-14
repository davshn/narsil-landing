---
title: Plan, Warnings and Ideas
description: 'How the Plan, Warnings and Ideas panels fill: update_plan steps, set_warnings, propose_idea, CI checks, open pull requests and a branch behind, read from git and gh.'
route: mastermind
order: 14
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/work/register.ts
  - repo: mastermind
    path: hooks/work/steps.ts
  - repo: mastermind
    path: hooks/proposals/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: app/renderer/warnings.js
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
---

## What it does

Three panels answer three questions about the conversation you are looking at: what is it doing, what should I check, and what did it notice that I might want to keep.

- **Plan** shows the conversation's task list: how many steps are done, then each step with its status (done, running, waiting) and who runs it: "Principal" (the main conversation), "Sesión: …" (a session started from it) or "Subagente: …" (a subagent). While the conversation has no steps, Plan lists its repository's open pull requests instead. The branch's own is marked "esta rama" ("this branch") and drafts "borrador" ("draft"). A click opens one in your browser, or you say "abre el PR 59" ("open PR 59").
- **Warnings** collects everything that needs your eyes, most urgent first.
- **Ideas** shows what Claude proposed outside its task, with a button to approve or discard each.

Warnings is built from three sources, in this order:

1. The sessions. The spending brake for each plan limit at or past 80 %, with when it resets. A session waiting on a permission or a question, on a decision (`needs-decision`), or blocked. A pull request's failing checks. A branch behind its default branch.
2. **"Para revisar"** ("to review"): the warnings Claude keeps for this conversation with the `set_warnings` tool.
3. **"Vulnerabilidades"**: the known vulnerabilities of the repository (guide [15](/en/mods/mastermind/vulnerabilities/)).

Ideas shows three things. First **"Por aprobar"** ("to approve"), the ideas the conversation proposed, each with ✓ to approve and ✗ to discard. Then the ideas of the folder's project record (guide [12](/en/mods/mastermind/projects/)). Last **"En Anduril"**, the project's open tasks in Anduril, the author's desktop mail and calendar assistant, which keeps a to-do list called "Pendientes". An approved idea goes there.

A panel whose part changed glows for a moment, and a long list scrolls inside its panel.

## How it works inside

None of this is read from the window. Each session's mod gathers it and sends it to the hub with its report (guide [2](/en/mods/mastermind/the-hub/)), and the window draws what the hub holds.

### Plan: following update_plan

The Claude desktop app has its own task list tool, `mcp__ccd_turn__update_plan`. The mod follows its calls in `hooks/work/steps.ts`. The input takes `items` (a new list), `done` (positions finished), `start` (a position that starts) and `advance` (finish the running step and start the next). `applyPlan` is pure:

```ts
// update_plan takes up to 12 steps; a step's text is a short phrase.
export const STEPS_MAX = 12
export const STEP_TEXT_MAX = 200
```

Who runs a step is decided by what the main conversation does while the step runs. A step an item gives to a session (its `session`), or a `start_session` call, marks a session. An `Agent` call marks a subagent. `handOver` writes that on the step in progress. A step that a new list still holds by its text keeps who ran it. A subagent's own `update_plan` changes nothing. Only the steps' short texts leave the session, never a brief.

### Warnings: what a mod can read

The mod reads each session's repository at most every two minutes and only reads it. Nothing is fetched or changed. From `hooks/boss/repo.ts` and the task log:

- The pull request of the branch, with `gh pr view`: its number, the names of failing checks (up to 10) and how many are pending. A pending check alone says nothing.
- The repository's open pull requests, with `gh pr list --state open --json number,title,url,isDraft --limit 10`.
- The default branch, with `git ls-remote --symref origin HEAD`, compared with `git rev-list --count` against the branch. When the commits were never fetched, the count is unknown and the panel says "no tiene lo último" ("it does not have the latest").

The spending brake needs no read of the repository: every session sends the plan's limits, and the window keeps the highest reading of the current period for each limit.

The hub keeps each field only in its shape and drops the rest. For example, `steps` are up to 12 of `{ text, status, runner, by? }`, `notes` up to 10 texts of up to 300 characters, and `prs` up to 10.

### set_warnings: Claude's own list

`set_warnings` is listed in every session, and a section of every system prompt asks Claude to keep it current:

```ts
export const NOTES_MAX = 10
export const NOTE_TEXT_MAX = 300
```

Each call replaces the whole list, so Claude calls it again when one is settled, and with an empty list when none is left. The prompt's examples of a warning are a risk, a check that failed or was skipped, something not verified, or a decision for you. The task list and the warnings are kept in `$.state`, so they outlive a reload.

### propose_idea: ideas wait for you

In the working agreement (guide [13](/en/mods/mastermind/orchestrator/)), Claude never saves an idea to Anduril itself. It calls `propose_idea` with a `name` (a short imperative), a `description` and, only for another repository's folder, a `project`. The code limits them: `NAME_MAX` is 120, `DESCRIPTION_MAX` 1000 and `PROPOSALS_MAX` 20. When 20 wait already, the tool tells Claude to put the idea under `IDEAS` in its report instead.

The idea is stored in `$.state`, so it survives a reload. Your click in the window does not call the mod. It reaches it through the hub: the window posts the decision, and at its next beat the mod reads the queue (`GET /sessions/<id>/decisions`). An approved idea is saved with Anduril's `save_task` under the project, which is the repository's folder name, also from one of its worktrees. A discarded one is dropped. When Anduril refuses, the idea stays with the reason, under a new id, so the window shows it again. The mod also reads the project's open tasks with Anduril's `list_tasks`, with the repository every two minutes and again after an approval. If it cannot, the panel says Anduril could not be read.

### Why a card and not a command

The `propose_idea` flow was built so that a conversation never writes to your to-do list on its own. You approve with one click or discard with another.

## Build it with Claude

Ask Claude for one panel and the data path to it. The idea it must get right is that the window never reads the repository: the mod reads it, off the beat, read-only and at a slow pace.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code mod `my-status`, report the repository's health with each session's report. At most every two minutes, and only reading, run `gh pr list --state open --json number,title,url,isDraft --limit 10` and `git rev-list --count` between `HEAD` and the default branch's tip taken with `git ls-remote --symref origin HEAD`, using `$.process.run` in the session's folder. Keep `{ prs, behind }` and add them to the report, dropping any field that is not in its shape. Add a tool `set_warnings` with up to 10 short lines, each call replacing the list, keep it in an atom and add it to the report too. Add a system prompt section that asks Claude to keep the tool current. Never run `git fetch`. Test the parsers with sample outputs, and test that the repository is read once in two minutes.

### What to check in Claude's answer

1. The repository is read at most every two minutes, off the report's critical path, with the clock awaited.
2. Only reading commands run: no `fetch`, `pull` or `checkout`. A failing `gh` leaves the field out, not an error.
3. Each call of `set_warnings` replaces the list, caps it at 10 lines, and the list is stored so a reload keeps it.
4. The hub or the report keeps a field only in its shape, and drops the rest.
5. The panel draws every text as text, never as HTML.

If a check fails, tell Claude what you see: "the panel stays red after I fixed the failing check and the checks pass".

### How the author asked for it

This one is recorded. `odd/tasks/window-panels.md` in narsil-mastermind keeps the words, with their typos.

#### Recorded: Plan and Warnings

The specs quote the author (2026-12-05). For Plan, S3:

> "en plan me vas a mostrar el listado de tareas que este haciendo la conversacion en esta charla y su estado, ese listado de (actualizamdo main, generando tests, etc) y si esta siendo ejecutado por la conversacion principal, una conversacion sacada de esta o un subagente"

In English: in Plan you will show me the list of tasks the conversation is doing in this chat and their state, that list of (updating main, generating tests, and so on), and whether it is run by the main conversation, a conversation taken out of this one, or a subagent.

For Warnings, S4:

> "los inconvenientes o cosas a revisar que veas en la tarea que estas haciendo"

In English: the inconveniences or things to check that you see in the task you are doing. The first of the author's words in the same log (L1) also asks for all the repository's vulnerabilities in that section, which [guide 15](/en/mods/mastermind/vulnerabilities/) covers.

The orchestrator task (`odd/tasks/orchestrator.md`, S4) records the idea for the sessions' warnings:

> "Warnings con contenido real: freno de gasto al 80 %, sesiones bloqueadas esperando una decisión, CI fallido y rama atrasada."

In English: Warnings with real content: spending brake at 80 %, blocked sessions waiting for a decision, failing CI and a branch behind.

#### Recorded: Ideas that wait for approval

`docs/decisions/2026-12.md` (2026-12-10) quotes the author:

> "en ideas deberian aparecer opciones para que yo apruebe o no con un boton, si yo las apruebo se van a anduril si no se eliminan, en ideas tambien deberia apareer lo que esta en anduril como hasta ahora"

In English: in Ideas there should be options for me to approve or not with a button; if I approve them they go to Anduril, if not they are deleted; Ideas should also show what is in Anduril, as until now.

#### Reconstruction from the commit history

- `ab7e334` (2026-12-05) "feat: report the conversation's task list and Claude's warnings". Its message: the mod follows `update_plan` and notes who runs the step in progress; `set_warnings` is "listed in every session and asked for in every system prompt".
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings".
- `955c606` (2026-12-10) "feat: list a repository's open pull requests in Plan and open them by click or voice", read "at the same two-minute pace as the checks".
- `6fc32c6` (2026-12-10) "feat: approve proposed ideas in the window before they reach Anduril". Sessions propose with `propose_idea` instead of saving.

## Reference code

These excerpts are quoted as they are from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

From `hooks/work/register.ts`, the tool Claude calls to replace its warnings:

```ts
const WARNINGS_TOOL = {
  name: 'set_warnings',
  description:
    "Narsil Mastermind: Replace the warnings the Narsil Mastermind window shows for this conversation: the problems or things to check you notice in the task at hand (a risk, a failing or skipped check, something not verified, a decision the owner should look at). Each one short line in the owner's language. An empty list clears them.",
  inputSchema: {
    type: 'object',
    properties: { warnings: { type: 'array', items: { type: 'string' }, maxItems: NOTES_MAX } },
    required: ['warnings'],
  },
}
```

From `hooks/proposals/register.ts`, the guard that keeps the waiting ideas bounded:

```ts
if (shown.length >= PROPOSALS_MAX)
  return {
    deny: `${PROPOSALS_MAX} ideas already wait for the owner in the window: put this one under IDEAS in your report.`,
  }
```

Also from it, the way a folder becomes the name Anduril files an idea under, worktrees included:

```ts
export function projectName(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean)
  const claude = parts.lastIndexOf('.claude')
  if (claude > 0 && parts[claude + 1] === 'worktrees') return parts[claude - 1] ?? ''
  const parent = parts[parts.length - 2] ?? ''
  if (parent.length > '-worktrees'.length && parent.endsWith('-worktrees'))
    return parent.slice(0, -'-worktrees'.length)
  return parts[parts.length - 1] ?? ''
}
```

## Common mistakes and how to test it

- **Reading the repository on every report.** A report goes out every five seconds. Read at most every two minutes, and never fetch.
- **Awaiting the clock wrongly.** The task log records that `$.clock.now()` resolves a promise, and the first version subtracted it unawaited, so the two-minute limit never held. A test caught it.
- **Awaiting the state in the report.** The mod's report reads a module copy of the list, because awaiting the state delayed reports and broke timing tests.
- **Trusting any shape.** A field that is malformed is dropped and the session is kept.
- **Counting pending checks as a problem.** Pending ones alone say nothing, only failing ones warn.
- **Saving an idea without asking.** `propose_idea` waits for you. A refused save keeps the idea, with the reason.
- **Drawing text as HTML.** Every text goes through `textContent`.

To test, `claude plugin test .` runs the mod's tests, including `hooks/work.test.tsx`, `hooks/proposals.test.tsx` and `hooks/boss/repo.test.ts`. The window's drawing is checked by `node --test --test-timeout=8000 app/test/*.test.mjs` (`panels` and `warnings` among them), and the hub's field checks by `node --test --test-timeout=8000 hub/server.test.mjs`. By hand: ask Claude for a three-step task with `update_plan`, then ask it to warn you about one thing with `set_warnings`, and watch both panels glow.

## Going further

- Guide [15](/en/mods/mastermind/vulnerabilities/) covers the third source of Warnings.
- Guide [16](/en/mods/mastermind/narsil-levels-and-mood/) covers the plan's limits at the top of the window.
- Add a line to Warnings for a failing deploy, and decide whether the mod, the hub or the window should know about it.
- Let the Plan panel show a step's start time. Which side holds the clock?

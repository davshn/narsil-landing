---
title: Projects with the facilitator
description: "How /idea and project_mode turn Claude into a project facilitator that shapes a brief, ideas, a plan and next steps one question at a time, and how closing sends them to Anduril's to-do list."
route: mastermind
order: 12
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/idea/register.ts
  - repo: mastermind
    path: hooks/idea/record.ts
  - repo: mastermind
    path: app/project.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/idea-port.md
---

## What it does

A project usually starts as a loose pile of thoughts. The facilitator turns the pile into a record: what problem you solve, what you want, which ideas you keep, the plan, and what to do next. Claude does the asking and the writing. You answer.

Type `/idea my-shelf` in a folder and the session enters the facilitator mode. From then on Claude shapes the project with you, one question at a time, through four stages:

1. **The brief:** the problem, the goal, the audience and the constraints.
2. **Ideas:** proposed and collected, then chosen or discarded.
3. **A plan** of ordered steps, built from the chosen ideas.
4. **Next steps:** the few concrete actions that come right after this conversation.

The record lives in the session's folder, in `docs/project/`:

- `project.json`: the record itself, which the tools write.
- `PROJECT.md`: a readable copy of it.
- `concept.<ext>`: the concept image, when there is one.

The commands, as the README lists them:

| Command                   | What it does                                                              |
| ------------------------- | ------------------------------------------------------------------------- |
| `/idea <name>`            | Starts a project in this folder and turns the mode on.                    |
| `/idea`                   | Resumes the folder's project.                                             |
| `/idea imagen`            | Asks Claude to make the concept image.                                    |
| `/idea cerrar`            | Leaves the mode. It refuses while the plan or the next steps are missing. |
| `/idea cerrar forzar`     | Leaves the mode even without them.                                        |
| `/idea cerrar sin enviar` | Leaves the mode without sending anything to Anduril.                      |

`imagen` means "image", `cerrar` "close", `forzar` "force" and `sin enviar` "without sending". The tool `project_mode` is always listed, so you can also say it in your own words, typed or dictated: "abre el modo idea para Estantería" ("open the idea mode for Estantería").

**Anduril** is the author's desktop mail and calendar assistant, and it keeps a to-do list called **Pendientes** ("pending"). Closing a project sends its tasks there, as tasks of a project with the same name: first the next steps, then the plan's steps, then the open and chosen ideas. Discarded ideas are not sent, and each item goes once. Without Anduril the tasks wait for the next close.

In the window (guide [4](/en/mods/mastermind/the-window/)), the **Brief** and **Ideas** panels on the left show the record live. Opening a project opens the window when it is closed and Electron is installed beside the mod.

## How it works inside

The mod splits the work in two files. `hooks/idea/record.ts` is pure: the record's shape, the Markdown copy, what closing sends and the facilitator's prompt. `hooks/idea/register.ts` owns the engine side: the tools, the command and the state.

### The mode lives in the session's state

The mode is an atom, so it survives a reload of the mod. The code spells the plugin and the key out as literals, because the engine lists a module's state from them:

```ts
const session = atom(
  { plugin: 'narsil-mastermind', key: 'idea' } as const,
  { isActive: false, project: null } as IdeaSession,
  { shape: 'idea-1' },
)
```

The comment above it explains the `shape` tag: change it when the fields change, and the engine declines what an earlier version stored.

### The facilitator is a section of the system prompt

While the mode is on, `facilitator(project)` adds a section to Claude's system prompt. It holds the rules of the conversation and the current record. The rules, quoted from `record.ts`:

- "Be proactive: propose concrete ideas, alternatives and tradeoffs without waiting to be asked."
- "Ask exactly one question at a time, then stop and wait for the answer."
- "Before saving, say in one or two lines what you will save; save once the person agrees."
- The four stages, and "Do not write product code in this mode unless the person explicitly asks for it."

The prompt also says to write the record in Spanish, since its plan, next steps and ideas become Anduril tasks. The commit `90bcea5` (2026-12-10) "feat: write ideas and Anduril tasks in Spanish" made that rule explicit.

### Tools that write the record

`project_mode` is always listed. While the mode is on, Claude also has `save_brief`, `save_plan`, `add_idea`, `set_idea_status`, `set_next_steps`, `attach_file`, `save_concept_image` and `get_project`. Claude never edits `docs/project/` by hand: the prompt says the record is kept "only through the Narsil Mastermind project tools".

The options of `project_mode` are `action` (`open` or `close`), `name`, `force` and `sendToAnduril`. `force: true` closes without a plan and next steps, and `sendToAnduril: false` closes without sending.

### Writes take turns

Every change reads the whole record, edits it and writes it back. Two calls at once would each write over the other. The code puts them in a queue, and a guard makes any write outside it fail loudly:

```ts
async function saveProject(io: Io, project: Project): Promise<Project> {
  // A new write path outside the queue is easy to add: this makes the tests catch it.
  if (!isQueued) throw new Error('project record writes must run through serialized()')
```

### What closing sends

`tasksFor(project)` builds the list, most actionable first: next steps, plan steps in order, then every idea that is not discarded. Each task has a key (an idea by its id, a step by its text) stored in `sentToAnduril`, so closing again sends only what is new. The task's description names the project, for example `Paso 2 de 5 del plan del proyecto "my-shelf" (Narsil Mastermind).`. Each task is saved with Anduril's `save_task` tool, whose project field is the project's name.

If Anduril answers with a refusal, the project says so and closing again sends the rest. Closing also refuses while `missingToClose(project)` is not empty, which is why Claude drafts a plan and next steps when you want to stop early.

### The window reads the record, never a path from the page

`app/project.cjs` reads `<folder>/docs/project/project.json` for the session the window shows. The page never sends a path. The main process takes the folder the hub reports for that session, reads at most 1 MB, and passes on only the fields the panels draw. The concept image is read only when it really lies inside `docs/project/`, links followed, as png, jpg or webp of at most 10 MB. A session folder that is a network share is refused, so Windows never sends your credentials to a share's server.

### The facilitator takes the place of a browser dashboard

Mastermind shows the record in the window's panels, not in a browser dashboard. The window no longer shows the plan, the next steps, the files or the concept image, but `/idea` still keeps them in the record. A closed project leaves the window until `/idea` opens it again (commit `d46ea16`).

## Build it with Claude

Ask Claude for a small facilitator mode with a record on disk. The idea it must get right is that every write goes through one queue and that a tool refuses to close a project without its plan.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code mod `my-facilitator`, add a project facilitator. `/start <name>` turns a mode on and keeps it in an atom with a `shape` tag. While it is on, add to the system prompt (`prompt.compose`) a section that tells Claude to ask one question at a time and to work in four stages: brief, ideas, plan, next steps. Register the tools `save_brief`, `save_plan`, `add_idea`, `set_next_steps` and `get_project`, which keep `docs/project/project.json` with `$.fs`. Run every write through one promise queue and throw if a write runs outside it. Also write a readable `PROJECT.md` after each change. Add a tool `project_mode` with `action: open | close`; closing must refuse while the plan or the next steps are empty, unless `force` is true. Check every API against the plugin-authoring types and add tests with `claude-code/testing`.

### What to check in Claude's answer

1. The mode is stored in an atom, so a reload keeps it, and the record is a JSON file with a `version` field.
2. Two tool calls at once do not lose a write: all writes go through one queue.
3. The tools that write the record are listed only while the mode is on; `project_mode` is always listed.
4. Closing without a plan or next steps is refused, with the missing parts named, and `force` overrides it.
5. Closing sends each task once: the sent keys are stored in the record.

If a check fails, tell Claude what you see: "I called `set_idea_status` and `add_idea` together and one idea disappeared".

### How the author asked for it

This one is recorded. `odd/tasks/idea-port.md` in narsil-mastermind keeps the author's words as specs.

#### Recorded: the step and the goal

The project's own plan, in `docs/project/PROJECT.md`, step 5, moves the facilitator's tools and the `docs/project/` record into the mod and has the window replace the browser panel. The task log (`idea-port.md`) records that the author started the work with the message recorded as L1 (2026-12-03):

> "Ya mergee, continúa con el paso 5"

In English: I already merged, go on with step 5.

#### Recorded: the layout of the window

The later layout change is recorded in `odd/tasks/window-panels.md`, spec S1 (2026-12-05): "vamos a eliminar files, y concepto no los veo muy utiles, vamos a pasar el brief a ese lado izquierdo, asi que al lado izquierdo va a quedar ideas y brief". In English: we will remove Files and Concept, I do not find them very useful; we move the brief to the left side, so the left side holds Ideas and Brief.

#### Reconstruction from the commit history

From `git log` in narsil-mastermind:

- `c55ca9e` (2026-12-03) "feat(mod): port narsil-idea's project facilitator". The tools, `project_mode`, `/idea`, the prompt and the closing to Anduril, in `hooks/idea/`.
- `ac53323` and `703a4bb` (2026-12-03) read the record of the shown session's folder, and only from inside it. An independent verifier found that a link at `docs/project` made the window read another folder's record; that was fixed.
- `fc3dfe3` (2026-12-03) draws the panels from the record.
- `52bd929` (2026-12-05) puts Brief above Ideas on the left.
- `6fc32c6` (2026-12-10) adds `propose_idea`, covered in guide [14](/en/mods/mastermind/plan-and-warnings/).
- `d46ea16` (2026-12-10) "fix: hide closed projects in the window until they open again".

One detail from the task log: the port fixed a bug of the original. `set_idea_status` checked the status with `in`, so a word like `toString` passed. It now checks own keys.

## Reference code

These excerpts are quoted as they are from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Comments in the files stay as the author wrote them.

From `hooks/idea/record.ts`, what is missing before a project can close:

```ts
export const missingToClose = (project: Project): string[] => [
  ...(project.plan.length === 0 ? ['a plan'] : []),
  ...(project.nextSteps.length === 0 ? ['next steps'] : []),
]
```

Also from `record.ts`, the start of what closing hands to Anduril (the idea branch is cut here):

```ts
export function tasksFor(project: Project): OutgoingTask[] {
  const of = `del proyecto "${project.name}" (Narsil Mastermind).`
  return [
    ...project.nextSteps.map(step => ({ key: `next:${step}`, kind: 'next step' as const, name: step, description: `Siguiente paso ${of}` })),
```

From `hooks/idea/register.ts`, the queue's guard shown above, and the input of `project_mode`:

```ts
properties: { action: { type: 'string', enum: ['open', 'close'] }, name: { type: 'string' }, force: { type: 'boolean' }, sendToAnduril: { type: 'boolean' } },
```

The record's shape is `{ version: 1, name, createdAt, updatedAt, brief, plan, ideas, nextSteps, files, concept }`, from `emptyProject`. An idea has a status of `open`, `chosen` or `discarded`, drawn in `PROJECT.md` as `○`, `✓` and `✗`.

## Common mistakes and how to test it

These come from the code and the task log:

- **Writing outside the queue.** Two calls at once overwrite each other. Keep one queue, and make a write outside it throw.
- **Letting Claude edit the record by hand.** The panels read `project.json`. Say in the prompt that only the tools write it.
- **Trusting a path from the page.** The window never asks for a path; it asks for a session. Test that a path sent by the page reads nothing.
- **Following a link out of the folder.** A junction at `docs/project` can point to another project. Check the real path of the record and of the image.
- **Checking a status with `in`.** It lets inherited names like `toString` pass. Check own keys.
- **Closing without a plan.** The facilitator is not finished until the plan and the next steps are saved. Refuse, and let `force` be explicit.
- **Sending the same task twice.** Keep the keys of what was sent, in the record.

To test, `claude plugin test .` runs the mod's tests, among them `hooks/idea.test.tsx` (17 tests when the facilitator was ported). The window's side runs with `node --test --test-timeout=8000 app/test/*.test.mjs`, where `app/test/project.test.mjs` and `bridge.test.mjs` hold the probes of the independent verifier. Try it by hand: `/idea my-shelf` in an empty folder, answer two questions, then look at `docs/project/PROJECT.md`.

## Going further

- The next guide, [13](/en/mods/mastermind/orchestrator/), is about directing work from one conversation. Its ideas also end in Anduril, through the approval step in guide [14](/en/mods/mastermind/plan-and-warnings/).
- Add a stage to the facilitator, for example risks, and see what `missingToClose` should ask for.
- Let the window show the plan and the next steps again.
- Send the project's tasks to another to-do list. The only place that knows Anduril is `sendToAnduril` in `register.ts`.

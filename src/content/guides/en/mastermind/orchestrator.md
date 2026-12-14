---
title: The orchestrator
description: "How /orquestar makes one conversation direct work across your repositories with a working agreement, a report format, a plan_usage tool and a spending brake at 80 % of the plan's limits."
route: mastermind
order: 13
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/boss/rules.ts
  - repo: mastermind
    path: hooks/boss/register.ts
  - repo: mastermind
    path: hooks/boss/repo.ts
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/decisions/2026-12.md
  - repo: mastermind
    path: odd/tasks/orchestrator.md
---

## What it does

When you work on several repositories, the hard part is not the code. It is remembering which task is where, what is waiting for you and what must not happen without you. The orchestrator is one conversation that holds that.

Type `/orquestar` ("orchestrate") in any conversation and it becomes the orchestrator. You direct work across the repositories in your projects folder, mostly by voice through the window (guide [11](/en/mods/mastermind/approving-by-voice/)). The orchestrator does the work itself, in the repository each task is about and in its own worktree. It starts subagents only when they are needed: independent pieces of an approved plan that can run at the same time, or reading wide enough to fill the conversation. It never opens another conversation.

| Command            | What it does                              |
| ------------------ | ----------------------------------------- |
| `/orquestar`       | Makes this conversation the orchestrator. |
| `/orquestar salir` | Leaves the mode.                          |

`salir` means "leave". The tool `orchestrator_mode` (`action`: `open` or `close`) is always listed, so you can ask for it in your own words. The mode is kept in the session's state, so it outlasts a reload. Opening it brings the window to this conversation.

Three things come with the mode:

- **The rules.** The system prompt carries them word for word, with the subagent brief and the report format.
- **The working agreement.** Every task follows it: plan first, a branch and a worktree, checks before every push, and nothing pushed, opened as a pull request or merged without you.
- **`plan_usage`.** A tool that says how much of each plan limit is used, when it resets, and whether the spending brake applies.

The rules are written for the author's own setup. They name `E:\Proyectos` as the folder that holds the repositories and write the owner's standing decisions into the text. Use the guide to learn the shape, then change those lines for your machine.

## How it works inside

All the rules live in one file, `hooks/boss/rules.ts`. `hooks/boss/register.ts` turns the mode on and off and delivers the text. `hooks/boss/repo.ts` reads each session's repository for Warnings (guide [14](/en/mods/mastermind/plan-and-warnings/)).

### One agreement, three channels

The same nine rules reach every conversation, with small differences in who approves and where ideas go. The code's type is `Channel = 'orchestrator' | 'direct' | 'lead'`:

- **`lead`:** the orchestrator itself, working for you directly in any repository.
- **`orchestrator`:** a project session that the orchestrator started, whose first prompt starts with `# Brief:`. It gets the agreement and the report format in its system prompt.
- **`direct`:** any conversation you open yourself. It gets the same agreement: you approve its plan in the conversation, and it works in its own worktree only when it has one.

So the rules stay in one place. The nine rules, in short:

1. **Plan first.** Report the opinion and the plan with `STATUS: plan` and change nothing until you approve.
2. **Git.** Never commit to `main`. Work on a branch from an up-to-date `main`, in its own worktree, with Conventional Commits and the project's checks before every push. One task, one branch, one regular pull request.
3. **gentle-ai review.** You approved the independent review in advance for every candidate, so the session runs its `granted` invocation at once. Pushing, the pull request and merging still follow rule 4.
4. **Wait for you before** pushing or opening the pull request, deleting what cannot be rebuilt, or changing something outside the task.
5. **Never** add pull request labels, merge, or touch a repository the task is not about.
6. **Artifacts** (code, comments, commits, pull requests, docs) are in English. Ideas and Anduril tasks are in Spanish.
7. **Ideas and corrections** noticed outside the task go to you with `propose_idea`, and in the report under `IDEAS`. Do not act on them.
8. **When finished,** go back to `main`.
9. **Pause and resume** on request: finish the step, report `STATUS: blocked`, and continue from `NEXT` later.

### The report format

Every turn ends with this report, and its first two lines must make sense alone, because the window reads them aloud first:

```
STATUS: plan | working | needs-decision | blocked | done
DECISION: <one question for the owner with its options, or "none">
SUMMARY: <two or three lines: what is true now>
DETAILS: <plan, changes, checks run with their results, branch and pull request>
IDEAS: <ideas or corrections outside this task, or "none">
NEXT: <what you do once the owner answers, or "nothing">
```

The window turns a report into speech with the decision first (guide [10](/en/mods/mastermind/reading-aloud/)), and Warnings shows the sessions whose last report says `needs-decision` or `blocked`.

### Subagents get the rules in their brief

A subagent does not get the mod's system prompt. So the orchestrator pastes the subagent rules into each brief, in full: do only your piece, never push or merge, run the checks and report each with its result, never delete what cannot be rebuilt, and when the piece looks wrong, stop with `STATUS: needs-decision`. The brief also quotes the owner's request word for word and the project's own `CLAUDE.md` rules. The orchestrator runs at most four at once, never two in the same worktree, and checks each diff and runs the checks itself before it believes a report.

### The spending brake

`BRAKE_PERCENT` is 80. With `plan_usage` the orchestrator reads the plan's 5-hour and weekly limits on every report and before starting a subagent. When any limit reaches 80 %, it starts no new subagent, finishes the step in progress and reports `STATUS: blocked`, telling you when the limit resets. `usageText` builds the answer:

```ts
const verdict =
  braking.length > 0
    ? `The spending brake applies (${braking.map((limit) => LIMIT_NAMES[limit.kind] ?? limit.kind).join(' and ')} at or past ${BRAKE_PERCENT} %): start no new subagent, finish the step in progress and pause.`
    : `Every limit is under ${BRAKE_PERCENT} %.`
```

The engine gives the limits through `$.session.usage()` (`five_hour` and `seven_day`, with `percentUsed` and `resetsAt`). On a plan without limits, `plan_usage` says none are known yet. The engine answers a tool registration with the tool only, so `plan_usage` stays listed after the mode closes and refuses there.

### How the mode reaches the prompt

The engine takes one unmatched `prompt.compose` hook per mod, so the facilitator's section and the orchestrator's go through one hook, each guarded by its own mode. A test pins both sections together. A user prompt that starts with `# Brief:` makes a session a project session.

### Decisions live in files

`docs/decisions/` holds one dated line per owner decision about how the orchestrator works, one file per month. The rules tell the orchestrator to add a line only for decisions about the orchestrator itself, and to propose it for the agreement when you correct something that should hold for every task.

## Build it with Claude

Ask Claude for a mode that changes the system prompt and offers a tool. The idea it must get right is that the rules come from a single source, delivered through one hook.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code mod `my-boss`, add an orchestrator mode. `/orchestrate` turns it on and `/orchestrate leave` turns it off; keep the mode in an atom. Put the rules in one file, `rules.ts`, as a string with a working agreement (plan first, a branch per task, nothing pushed or merged without me) and a report format that ends every turn with `STATUS`, `DECISION`, `SUMMARY`, `DETAILS`, `IDEAS`, `NEXT`. Add that text to the system prompt through `prompt.compose` only while the mode is on. Register a tool `plan_usage` that reads `$.session.usage()` and says, for the 5-hour and weekly limits, how much is used and whether any is at 80 % or more; refuse the tool outside the mode. Check every API against the plugin-authoring types and test that the section appears only while the mode is on.

### What to check in Claude's answer

1. The rules are one constant in one file, and the section is added by `prompt.compose` only while the mode is on.
2. The mode survives a reload because it is stored in an atom.
3. `plan_usage` returns the percent used for each limit and says whether the 80 % brake applies, with the word "reset" when it knows when.
4. A session that did not turn the mode on gets no orchestrator text.
5. The report format is quoted in the rules, not summarized.

If a check fails, tell Claude what you see: "the orchestrator rules also show up in a conversation where I never typed the command".

### How the author asked for it

This one is recorded. `docs/decisions/` and `odd/tasks/orchestrator.md` in narsil-mastermind keep the words.

#### Recorded: the goal and the decisions

The project's goal in `docs/project/PROJECT.md` names it: orchestrating with sessions per project, a working agreement, reports, a spending brake, pause and resume, decisions and Anduril.

The task log (`orchestrator.md`, L1, 2026-12-04) records the order that started the step: "Ya mergee, continúa con el paso 6" (I already merged, go on with step 6). Its S5 records the author's choice of how to turn the mode on, "Modo con comando (Recomendado)": a `/orquestar` command and a tool `orchestrator_mode` "para pedirlo con palabras o por voz" (to ask for it in words or by voice).

The decision of 2026-12-10 changed how the orchestrator works. The author wrote:

> "la otra opcion es hacer las tareas que requieran orquestacion en la conversacion principal y solo sugagentes cuando sea necesario (nunca abrir conversaciones nuevas ya que es un complique y no puedo manejarlo por voz)"

In English: the other option is to do the tasks that need orchestration in the main conversation and use subagents only when needed (never open new conversations, since it is a complication and I cannot handle it by voice). The same entry records "asegurate que las reglas de mastermind se cumplan, no son opcionales" (make sure Mastermind's rules are followed, they are not optional).

The spending brake was an idea adopted on 2026-11-27, recorded in `docs/decisions/2026-11.md`: "a spending brake at 80 % of the plan limits with written checkpoints".

#### Reconstruction from the commit history

- `e91db3e` (2026-12-04) "feat(mod): orchestrate with narsil-boss's rules from any session". The mode, the rules and `plan_usage`.
- `0c6df2e` and `4d34c7a` (2026-12-04) report what Warnings reads from every session and draw it.
- `f234a29` (2026-12-05) "feat(boss): give every conversation the working agreement and the report format".
- `6ca0837` (2026-12-10) "feat(orchestrator): work in its own conversation with subagents, never new sessions". Its message gives the reason: under Remote Control the Claude app refuses to start a session in another folder, and the owner cannot follow other conversations by voice.

## Reference code

These excerpts are quoted as they are from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT).

From `hooks/boss/rules.ts`, the constants that mark a project session and the brake:

```ts
export const BRIEF_MARK = '# Brief:'

/** The 80 % of the spending brake, on any plan limit. */
export const BRAKE_PERCENT = 80
```

The three channels:

```ts
type Channel = 'orchestrator' | 'direct' | 'lead'
```

The first rule of the agreement, as the template builds it, with `approves` changing by channel:

```ts
1. **Plan first.** Before changing anything, report your opinion and plan, with \`STATUS: plan\`. Cover the approach, the files, the risks, and anything in the request that looks wrong or conflicts with the code. ${approves} If the plan changes materially later, stop and report again.
```

## Common mistakes and how to test it

- **Opening other conversations.** Under Remote Control the app refuses it, and you cannot follow it by voice. Do the work in the orchestrator's own conversation.
- **Two writers in one worktree.** The rules forbid it. Give each subagent its own.
- **Believing a report.** The orchestrator reads the diff and runs the checks itself before it tells you a task is done.
- **Starting a subagent past the brake.** Read `plan_usage` before starting one, not after.
- **Subagents without the rules.** A subagent never sees the system prompt. Quote the rules in its brief.
- **Rules that differ in two places.** A project session, a direct session and the orchestrator share one text built by `agreementRules`. A copy in a `CLAUDE.md` drifts.
- **Leaving your own paths in.** `E:\Proyectos` is the author's. Change it before you share the rules.

To test, `claude plugin test .` runs `hooks/boss.test.tsx` (the mode, the sections, `plan_usage`, the brief) and `hooks/boss/repo.test.ts` (the parsers that read `gh` and `git`). During the orchestrator step, the log counted 79 passing mod tests. Try it by hand: type `/orquestar`, ask for a small task, and check that the first answer is a report that starts with `STATUS: plan` and that nothing changes before you approve.

## Going further

- Read the next guide, [14](/en/mods/mastermind/plan-and-warnings/), for what the panels show about the sessions the orchestrator directs, and where its ideas wait for your approval.
- Put the spending brake at a different percent and see which tests and texts need to change.
- Add a rule of your own to the agreement and note why in `docs/decisions/`, with the date and your words, as the author does.
- Compare with guide [12](/en/mods/mastermind/projects/): the facilitator shapes what to build, the orchestrator directs how it gets built.

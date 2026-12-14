---
title: Permissions and questions
description: "How the mod waits for the window's answer to Claude's permissions and questions with no time limit while the window is open, falls back to the usual prompt, and keeps the hub out of reach."
route: mastermind
order: 7
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/hub-guard.ts
  - repo: mastermind
    path: hooks/attachments.ts
  - repo: mastermind
    path: hooks/label.ts
  - repo: mastermind
    path: hooks/attachments.test.ts
  - repo: mastermind
    path: hooks/register.test.tsx
  - repo: mastermind
    path: app/renderer/asks.js
  - repo: mastermind
    path: app/renderer/cards.js
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
  - repo: mastermind
    path: odd/tasks/window.md
---

## What it does

Claude Code asks you things. A permission: "may I run this command?" A question: "which option do you want?" Normally each one waits for you in the terminal or in the Claude app, and you have to be there.

With Narsil Mastermind, while its window is open, every permission and every question from every session also appears as a **card** over the mind map. A permission card shows the session, the tool, and the whole of what you are approving, with `Permitir` ("Allow") and `Denegar` ("Deny"). A question card shows each question with its options and a field for another answer, and `Responder` ("Answer") becomes available once every question has an answer. Both cards say `sin límite` ("no limit"): the session waits for as long as the window is open.

Three things to know:

- You can answer from the card, with no time limit. The voice can also answer, which is [approving by voice](/en/mods/mastermind/approving-by-voice/). This guide is about the side that waits.
- If the window closes, the session stops waiting and Claude's usual prompt shows. With the window closed from the start, the usual prompt shows at once.
- Some calls are never offered to the window: the ones that touch the hub itself.

## How it works inside

The mod does the waiting. The window only answers through the hub ([the hub](/en/mods/mastermind/the-hub/)). A permission is decided in the `classic.PermissionRequest` hook, a question in `tool.call`.

### The permission, step by step

The hook fires when Claude Code is about to ask you, after its rules and mode have been applied. The mod's order of checks in `hooks/register.tsx` is:

1. **A file the window attached.** A `Read` of a file in the attachments folder is allowed without asking. See the attachments rule below.
2. **The summary.** `permissionSummary` builds what you would approve: for a shell command alone, the command; for anything else, the tool's name and the whole input as JSON. If it does not fit in 2000 characters, there is no summary. The usual prompt decides, never a window or a voice that saw part of it. The comment says why: "a yes approves all of the input, so all of it is shown".
3. **The question tool.** `AskUserQuestion` has its own permission, which stays with Claude's prompt. Its answers are asked in `tool.call`, so a window allow here would approve it with no answer.
4. **The hub guard.** A call that names the hub's own files or port goes to the usual prompt. See below.
5. **The wait.** Only now does `askByVoice` run. The name is old: it serves the card and the voice alike.

### The wait

`askByVoice` asks the hub whether the window is open (`GET /window`). The window beats every 3 seconds, and the hub counts it open for 10 seconds after its last beat. If it is not open, the answer is `undefined` and the usual prompt shows.

If it is open, the mod posts the ask (`POST /asks`, with `openEnded: true`, which tells the window there is no countdown) and asks the hub in **rounds of 25 seconds** (`GET /asks/<id>?wait=25000`, since the hub answers at most 30 seconds). Between rounds it checks that the window is still open and that the turn is still running. The loop stops when one of these happens:

- The ask is answered.
- The window closes.
- The turn ends.

Whatever happens, the ask is withdrawn with `DELETE /asks/<id>` in a `finally`. While it waits, the session reports `waiting`, so the conversation's row in the window reads `TE NECESITA` ("needs you").

### What counts as an answer

Only a plain answer decides. For a permission the reply must be exactly `allow` or `deny`. A deny carries a reason; if the reply has none, it gets `Denied by voice in Narsil Mastermind.`, and the window's own Denegar sends `Denied from the Narsil Mastermind window.`. Anything else, such as a reply of another shape, a hub that is down, or a slow one, is `undefined`, and the usual prompt shows. A failure never becomes an allow.

For a question, the answers must cover **every** question asked, each with text, and nothing else. The answer goes back as the tool's result, `{ result: { questions, answers } }`, and the engine's dialog never opens. An answer to a question nobody asked, or one that leaves one out, opens the usual dialog.

### What the hub allows to reply

The hub answers a permission only for a request that carries the window's key (`POST /asks/<id>/reply`). The token alone, which every session holds, answers nothing and queues nothing. The mods sign their requests, and the hub proves itself in its answers, so a program that took the hub's port while no hub ran learns no token and cannot answer for the hub. An answer without the proof counts as a hub that is down, and the usual prompt shows.

These are local secrets, and no guide here asks you to type one:

- **The token** is made once, kept in the mod's store, and written by the hub to `hub.json` in its state folder (`%LOCALAPPDATA%\narsil-mastermind` by default). It never leaves the computer. The README does not describe a rotation command.
- **The window's key** is made once by the window and kept encrypted for your Windows user (`window-key` in the window's own data folder). The hub keeps only its hash and forgets it when it quits.
- The keys of the voice services are another matter: [keys and privacy](/en/mods/mastermind/keys-and-privacy/).

### The hub guard

`hooks/hub-guard.ts` exists for one reason. With the token in `hub.json`, a session could ask the hub for its own permissions. So a call whose input names any of these is asked by Claude's own prompt, never through the window or the voice:

- `hub.json`.
- The mods' store (`.claude\plugins\store`, where the token is kept).
- A file in the hub's state folder other than an attachment.
- The hub's port on this computer: `127.0.0.1:47290`, `localhost:47290` or `[::1]:47290`.

The README states the limit: the guard "reads the input as written, so a path or address put together by a script is not seen." It is a barrier against the plain case, not against a script that builds the path.

### The attachments rule

Files you attach in the chat are copies in one folder. `hooks/attachments.ts` lets Claude `Read` a file there without asking, only when all of this holds:

- It is directly in the attachments folder, not below or beside it.
- Its name is only letters, digits, dots, dashes and underscores, as the window writes them.
- The path has a drive, no `..`, no stream and no `\\?\` prefix.
- It is not a Windows device name such as `CON`, `NUL` or `COM1`.

Any other tool on that folder, or any other file, is asked as usual. The README admits a limit: the check reads the path as written and does not follow links, so a link someone made in that folder would be read too. Making one is itself a command Claude asks for.

## Build it with Claude

Ask Claude for the waiting, not for a new permission system. The hard part is the failure paths: every one of them must end in the usual prompt.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code plugin `my-approvals`, in the `classic.PermissionRequest` hook, ask my local server whether my window is open. If it is, post the permission (tool name and the whole input as text, only if it is under 2000 characters) and wait for the answer in rounds of 25 seconds, with no overall time limit, as long as the window is still open and the turn is still running. Return `{ decision: { behavior: 'allow' } }` only when the reply is exactly `allow`, and a deny with a reason only when it is exactly `deny`. In every other case, including a failed or slow server, return `next(e)` so Claude's own prompt shows. Always withdraw the ask when done. Skip the window for any call whose input mentions the server's own port or its state file. Before writing anything, check the `plugin-authoring` skill for the exact hook API; do not invent calls. Test: window closed, window closing mid-wait, a reply that is neither allow nor deny, a server that is down, and a 3000-character command.

### What to check in Claude's answer

1. The hook returns an allow only for a literal `allow` from the server. Everything else returns `next(e)`.
2. With the window closed, nothing waits: the usual prompt shows at once.
3. The wait has rounds shorter than the server's cap, and checks between rounds that the window is open and the turn still runs.
4. The ask is withdrawn in every path, including errors.
5. A command too long to show whole is never offered to the window.
6. A call that names the server's own port or file goes to the usual prompt.
7. For questions, an answer that leaves one out is refused.

If a check fails, tell Claude what you see: "a closed window leaves the permission waiting for 30 seconds".

### How the author asked for it

This one is recorded. `odd/tasks/mod-bridge.md` in narsil-mastermind keeps the author's decision in its spec S5 and its log L2. The first version was a time-limited wait. The option the author chose, as the task log quotes it, reads:

> "Si la ventana está abierta, espera tu respuesta por voz hasta 30 s y después muestra el aviso nativo para que hagas clic. Sin ventana, muestra el aviso nativo de inmediato."

In English: if the window is open, it waits for your voice answer up to 30 s and then shows the native prompt so you can click. Without a window, it shows the native prompt at once. The log entry L2 (2026-12-04) records the choice as `"Si la 1"` ("Yes, the first one").

`odd/tasks/window.md` records the choice for the cards (L3, 2026-12-04): `"Mostrarlos con botones (Recomendado)"` ("Show them with buttons (Recommended)"). The two constraints behind the voice side come from the brief in `docs/project/PROJECT.md`: "Aprobar por voz exige una palabra de confirmación distinta y leer en voz alta qué se aprueba." ("Approving by voice requires a distinct confirmation word and reading aloud what is approved.") and "Ignora el audio de fondo." ("Ignore background audio.")

#### Reconstruction from the commit history

The no-limit rule is not recorded as a request. It arrived in two commits:

- `1d78e25` (2026-12-04) "feat: let questions wait for a spoken answer with no time limit". Its message: "While the window is open, a session waits for the answer to Claude's question as long as it takes, asking the hub in 25 s rounds; it stops when the window closes or the turn ends."
- `c246f4b` (2026-12-06) "feat: let a permission wait for the window's card with no time limit".

The guard came later, as `06bb397` (2026-12-13) "fix(mod): ask calls on the hub's own files or port natively, never through the window". The signed requests and the window's key came on the same day: `21bb12d` (2026-12-13) "sign the mod's requests so a program on the hub's port gets no token and approves nothing" and `5d443e4` (2026-12-13) "take a reply or a message for a session only with the window's own key".

The attachments rule is `0213d73` (2026-12-07), and `8af071c` added "refuse device names".

## Reference code

These excerpts are quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Your own version may differ and still be right.

From `hooks/register.tsx`, the rounds of the wait:

```ts
for (;;) {
  const waited = await hubFetch($, `/asks/${id}?wait=${ASK_ROUND_MS}`, {
    timeoutMs: ASK_ROUND_MS + 5000,
  })
  state = waited.ok ? parse(waited.text) : undefined
  if (state?.status !== 'pending') break
  await $.clock.sleep(ROUND_PAUSE_MS).catch(() => undefined)
  if (turnsEnded !== turn || !(await isWindowOpen($))) break
}
```

From the same file, only a literal allow or deny decides:

```ts
function permissionDecision(reply: Record<string, unknown>): Decision | undefined {
  if (reply.decision === 'allow') return { decision: { behavior: 'allow' } }
  if (reply.decision !== 'deny') return undefined
```

And the hook's order, from `classic.PermissionRequest`:

```ts
if (summary === undefined || e.tool_name === 'AskUserQuestion') return next(e)
if (await namesHub($, e.tool_input).catch(() => true)) return next(e)
const voice = await askByVoice(
  $,
  { kind: 'permission', tool: e.tool_name, summary },
  permissionDecision,
).catch(() => undefined)
return voice ?? next(e)
```

Note `.catch(() => true)` on the guard: when the check itself fails, the call is treated as touching the hub.

## Common mistakes and how to test it

These come from the code, its tests and the task log's own findings:

- **Cutting a long command.** The task log records a bug found by its independent verifier: a command over 2000 characters was cut silently, "so a spoken yes approved what nobody heard". Now there is no summary and the usual prompt decides.
- **Waiting with the window closed.** Check the window first. Otherwise a closed window delays every prompt.
- **A wait that never ends.** Check between rounds that the window is open and the turn still runs.
- **Treating "not allow" as "deny".** Anything other than a literal answer must fall through to the usual prompt.
- **Leaving the ask in the hub.** Withdraw it in a `finally`.
- **A question answered halfway.** Require an answer for every question.
- **Opening a way to answer your own permissions.** Keep calls on the hub's own files and port out of the window's reach, and know that a script can still build a path.

To test, `claude plugin test .` runs `hooks/register.test.tsx` and `hooks/attachments.test.ts`. Read these names: "a permission waits for its reply as long as the window is open, with no time limit", "a permission still unanswered when the window closes withdraws the ask and shows the native prompt", "a reply that is neither allow nor deny shows the native prompt", "with the window closed, the native prompt shows at once and no ask opens", "a permission too long to show whole goes to the native prompt, never to the voice", "a question still unanswered when the turn ends is withdrawn", "a program that took the hub's port gets no token, approves no permission and dictates no prompt" and "nothing outside the folder, below it, or reached by a trick counts as attached". The task log also says what was not checked in a real session: whether the usual prompt stays hidden during the wait.

## Going further

- Approving a permission by saying `Confirmo`, and what makes background audio approve nothing: [approving by voice](/en/mods/mastermind/approving-by-voice/).
- Some prompts are the Claude app's own cards, such as starting a session in another folder. Hooks cannot see them, so they are never approved by voice or by the window. [The window](/en/mods/mastermind/the-window/) shows what the session waits for.
- The keys of the voice services and what leaves the computer: [keys and privacy](/en/mods/mastermind/keys-and-privacy/).
- The chat that sits beside the cards: [chat and prompts](/en/mods/mastermind/chat-and-prompts/).

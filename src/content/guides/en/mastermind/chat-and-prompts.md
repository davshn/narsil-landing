---
title: Chat and prompts
description: "How the window's chat is rebuilt from the conversation, how your typed or dictated prompts reach the session, and how the live reply, slash commands, Detener and attachments work."
route: mastermind
order: 6
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hooks/chat.ts
  - repo: mastermind
    path: hooks/register.tsx
  - repo: mastermind
    path: hooks/suggest.ts
  - repo: mastermind
    path: hooks/chat.test.ts
  - repo: mastermind
    path: app/attachments.cjs
  - repo: mastermind
    path: app/renderer/view.js
  - repo: mastermind
    path: app/renderer/attachments.js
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

Below [the mind map](/en/mods/mastermind/mind-map/), the window has a chat. It shows the conversation you chose in the list of conversations: your messages as you wrote them, and Claude's answers as Markdown reads (headings, bold, code, lists, quotes, tables). Its box sends a prompt to that conversation, and you do not need the Claude app in front to do it.

What you can do from the chat:

- **Write a prompt.** Enter sends, Shift+Enter starts a new line, and the box grows up to about eight lines. The prompt goes to the session as if you had typed it in Claude.
- **Watch the reply as it is written.** While a turn runs, a last dim bubble with a caret shows the text Claude is writing. It disappears when the answer reaches the chat.
- **See your queue.** A message still waiting shows as a dim bubble marked `En cola` ("Queued"). A pencil takes it back into the box to edit, and a cross cancels it.
- **Run a slash command.** Type `/` at the start and the window lists up to eight matching commands over the box.
- **Stop and resume.** A red square stops the turn that runs. Afterwards a play button sends `Continúa donde lo dejaste.` ("Continue where you left off."), and the session reads `detenida` ("stopped").
- **Accept a suggestion.** With the box empty, a guess at your next message shows dim in it. The right arrow or Tab puts it in the box.
- **Attach files.** A clip button, drag and drop, or paste.
- **Copy.** A button on each message copies it as written, and one on each code block copies the code alone.

Dictating a prompt by voice uses the same path as typing it. That part is in [dictation](/en/mods/mastermind/dictation/).

## How it works inside

The window never talks to Claude. The chat is a view of what the mod in each session reports to the hub, and the box only adds to a queue the mod reads. See [the hub](/en/mods/mastermind/the-hub/) for the server and [the window](/en/mods/mastermind/the-window/) for the app.

### The chat is rebuilt from the conversation

The hub keeps the chat in memory. When it restarts, or when you start a session that was running before, that memory is empty. So the mod rebuilds it from the conversation itself. `hooks/chat.ts` is pure: it takes the session's messages (read with `$.session.messages`) and returns the entries.

- Each message of yours counts, and so does the **last answer of each turn**.
- Tool results, task notifications, system reminders, the summary of an earlier conversation and command lines are left out. A text that starts with `<` is not a message of yours.
- A turn still running has no answer yet.
- The newest 200 are kept, and the whole body must fit under the hub's request limit, so the oldest entries are dropped until it does.

The rebuild runs when the mod loads (a conversation started, resumed or reloaded) and whenever the hub answers a report with `201`, which means "I did not know this session". It replaces what the hub held. After that, new entries arrive live: your message at the start of a turn and Claude's answer at its end. What the hub forgets, such as Claude's actions between two messages, does not come back with a rebuild.

### Your prompts go through a queue

The box posts the text to `POST /sessions/<id>/prompts`. The hub queues up to 50 per session and refuses more with `429`. That call needs the window's own key, so nothing but the window can queue a prompt (see [permissions and questions](/en/mods/mastermind/permissions-and-questions/)).

The mod reads the queue at every beat (every 5 seconds) and submits each prompt, in order, with `$.prompt.submit` and `asUser: true`, so Claude treats it as your own message. When the session is idle, each starts a turn. While a turn of the main conversation runs, a second check each second lets a message enter that turn after the tool calls under way (`wait: false`), as a message typed mid-turn in the app does. A subagent's turn alone takes none. A message that enters a running turn shows in the chat as it enters, and not again if it then starts a turn of its own.

While prompts wait in the hub, the window shows them after the chat as `En cola`. The pencil and the cross call the hub's `DELETE /sessions/<id>/prompts/<promptId>`. Once the mod has taken a message, it cannot be taken back from the window.

### The live reply

While a turn of the main conversation runs, the mod sends the text Claude is writing to `POST /sessions/<id>/live` every half second. The window reads it twice a second. The hub keeps it in memory only, and clears it when the answer reaches the chat. The voice still reads only the finished answer.

### Slash commands

With its first report, the mod sends the session's slash commands, from `$.command.list()`. A window message that starts with a slash and names one of them is run with `$.command.run`. It does not go to Claude. Its line shows in the chat, and under it what the command printed. One sent while a turn runs waits in the hub for the turn to end. A name the session does not have is answered in the chat: `No hay ningún comando /x en esta sesión.` ("There is no command /x in this session.").

### The suggested prompt

After each turn of the main conversation, while the window is open, the mod asks Haiku for one short line with your likely next message, from your last message and Claude's answer. The Claude app gets its own guess from the engine on a channel no hook hears, so this is **one more Haiku request per turn, counted in the session's cost**. A guess that fails, or arrives once another turn started, is dropped. If the engine offers one through `prompt.suggest`, that one is taken instead.

### Detener and Reanudar

While the main conversation's turn runs, the report says `running`, and the mod asks the hub every second whether the window's Detener was pressed. If so, it ends the turn with `$.turn.abort`. A turn stopped that way, or with Esc, leaves the session `paused` until its next turn, so the window offers Reanudar.

### Attachments

A mod cannot put a file's bytes into a prompt. So the window's main process copies each file into an attachments folder under a plain name, and the message lists the paths after your text: `Adjuntos (ábrelos con Read): …` ("Attachments (open them with Read)"). Claude opens them with `Read`, which shows images and PDFs.

- Up to 10 files per message. A file over 30 MB, a folder, or a pasted picture that is not PNG, JPEG, GIF or WebP is not attached, and a note under the chat says why.
- Copies attached more than 7 days ago are removed when the window opens and before each new copy.
- The folder is the hub's state folder plus `attachments` (`%LOCALAPPDATA%\narsil-mastermind\attachments` by default).
- The mod lets Claude read that folder, and nothing else around it, without asking. The exact rule is in [permissions and questions](/en/mods/mastermind/permissions-and-questions/).

## Build it with Claude

Ask Claude for the chat in the order it really works: the view is a copy, the queue is the truth. If Claude lets the window talk to the session directly, you lose both safety and order.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Claude Code plugin `my-chat`, add a chat that a separate local window can read and write through a small local server. In a `turn.start` hook post `{ from: 'you', text }`, and in `turn.complete` post `{ from: 'claude', text: lastAnswer }`, both without awaiting. Every 5 seconds, take the queued prompts from the server, oldest first, and submit each with `$.prompt.submit({ text, asUser: true })`; if a turn is running, pass `wait: false` so it enters that turn. Add a `chatFromMessages` function in its own file that rebuilds the chat from `$.session.messages`: keep your messages and the last answer of each turn, drop tool results, reminders and notifications, and keep the newest 200. Call it when the plugin loads. Before writing anything, check the `plugin-authoring` skill for the exact hook and `$.prompt`, `$.session` and `$.turn` calls; do not invent any. Test `chatFromMessages` with a conversation that has tool results and a running turn.

### What to check in Claude's answer

1. The window never calls Claude. It posts to the server and the mod submits.
2. The mod submits with `asUser: true`, and with `wait: false` only while its own turn runs.
3. The rebuild keeps your messages and each turn's last answer, and leaves out tool results and reminders.
4. A turn still running has no answer in the rebuilt chat yet.
5. The queue has a limit and a way to take a message back.
6. A prompt typed while a turn runs does not start a second turn on top of it.

If a check fails, tell Claude what you see: "the rebuilt chat shows every tool result as a message".

### How the author asked for it

The chat is part of the design that `docs/project/PROJECT.md` records in the idea `dzdprx`. Its last words:

> "y el chat con su cuadro de texto como en la app."

In English: and the chat with its text box as in the app.

Later features of the chat are recorded in one place only: the attachments. The same file keeps the idea `3sbj0k`:

> "Adjuntos desde Mastermind: 📎, arrastrar y pegar en el chat, y por voz «agrega un pantallazo de Chrome» o «agrega el archivo informe de Descargas». Cada archivo se copia a una carpeta propia y su ruta va con el mensaje; Claude solo puede leer esa carpeta sin preguntar."

In English: attachments from Mastermind: the clip, drag and paste in the chat, and by voice "add a screenshot of Chrome" or "add the file report from Downloads". Each file is copied to a folder of its own and its path goes with the message; Claude can read only that folder without asking.

And plan step 12 in the same file orders the work: "primero 📎, arrastrar y pegar en el chat de la ventana (...); después pantallazos y archivos por voz" (first the clip, drag and paste; then screenshots and files by voice).

The log in `odd/tasks/window.md` has a spec for the chat, S6, but the agent wrote it, so it is not quoted here as the author's.

#### Reconstruction from the commit history

The other features have no recorded request, only commits in narsil-mastermind:

- `d5e92cf` (2026-12-09) "feat: rebuild a conversation's chat from its own messages when the hub has none", and `2d0d401` "fix: rebuild a conversation's chat whenever the mod loads". The second one's message says why: "A conversation the hub already knew never got its chat rebuilt".
- `5f12803` (2026-12-10) "feat: stop and resume a conversation from the window".
- `c66ef9f` (2026-12-11) "feat: offer the Claude app's suggested prompt in the window's chat", then `d4566c0` (2026-12-13) "feat: guess your next message with Haiku after each turn, for the window's chat box".
- On 2026-12-12: `40adc1d` "send the window's messages into the running turn", `7041eda` "show Claude's reply in the window's chat as it is written", `e63335d` "show Claude's actions in the window's chat, and keep a longer history", `120f727` "run the session's slash commands from the window", and `3dec3d8` "show the messages waiting in the hub in the window's chat, to edit or cancel them".
- `0213d73` (2026-12-07) "feat: attach files to a message from the window".

## Reference code

These excerpts are quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Your own version may differ and still be right.

From `hooks/chat.ts`, what the rebuild keeps:

```ts
export function chatFromMessages(messages: readonly Message[], options: { isTurnRunning?: boolean } = {}): ChatEntry[] {
  const chat: ChatEntry[] = []
  let answer: string | undefined
  const closeTurn = () => {
    if (answer !== undefined) chat.push({ from: 'claude', text: answer })
    answer = undefined
  }
```

From `hooks/register.tsx`, how a queued prompt enters, in a running turn or as a new one:

```ts
if (!isInTurn) {
  await $.prompt.submit({ text, asUser: true })
  continue
}
await $.prompt.submit({ text, asUser: true, wait: false })
chatMidTurn($, text)
```

And the Detener, which ends the turn only while it is the session's own:

```ts
if (!held || typeof held !== 'object' || (held as { stop?: unknown }).stop !== true) return
if (mainTurn === turnId) await $.turn.abort({ turnId })
```

## Common mistakes and how to test it

These come from the mod's code and tests:

- **Showing a tool result as a message.** The rebuild must drop results, reminders and task notifications. Test it with a conversation that has all three.
- **Rebuilding only once.** A conversation the hub already knew once never got its chat back. Rebuild when the mod loads and when the hub says it does not know the session.
- **Starting a second turn.** While a turn runs, a message must enter it, not queue a new one behind it. A message that enters and then also starts its own turn must show once.
- **A seed too big for the hub.** Drop the oldest entries until the body fits, as `fitting` does.
- **Hiding the cost of the guess.** The suggested prompt is one extra model request per turn. Say so.
- **Reading an attachment from anywhere.** The window copies files into one folder under plain names. Do not let a path outside it through.

To test, `claude plugin test .` runs `hooks/chat.test.ts`: "the chat is each of your messages and the turn's last answer, as the window shows it", "a task notification, a summary of an earlier conversation and a command line are no message of yours" and "a turn still running has no answer yet, and the newest 200 are kept". `hooks/register.test.tsx` has "dictated prompts are submitted in order, as your own words, at the next beat", "while a turn runs, a message from the window enters it within a second and shows in the chat" and "a stop from the window ends the running turn within a second, and the session reports it stopped until its next turn".

## Going further

- The next guide covers the other thing the window answers for you: [permissions and questions](/en/mods/mastermind/permissions-and-questions/).
- Your voice can write into the same box: [dictation](/en/mods/mastermind/dictation/), and the window reading answers back: [reading aloud](/en/mods/mastermind/reading-aloud/).
- A session can keep a list of steps and warnings next to the chat: [plan and warnings](/en/mods/mastermind/plan-and-warnings/).
- The actions between two messages show as one row in the chat: closed, how many and the last, with ✓, ✗, ⊘ or … for one still running. Opening it lists each action, and a subagent's is marked `Agente:`.

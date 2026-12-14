---
title: The hub
description: 'How the hub works: one local server on 127.0.0.1 that every session reports to and the window reads from, with a token, signed requests and an idle timeout.'
route: mastermind
order: 2
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: hub/server.mjs
  - repo: mastermind
    path: hub/registry.mjs
  - repo: mastermind
    path: hooks/hub.ts
  - repo: mastermind
    path: hub/server.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: docs/project/PROJECT.md
  - repo: mastermind
    path: odd/tasks/mod-bridge.md
---

## What it does

Claude Code runs each conversation on its own. A conversation cannot see another one, and a window cannot reach inside a conversation. Mastermind needs both: one window that shows every conversation, and conversations that wait for what you decide in that window. The hub is the meeting point.

It is a small Node server, `hub/server.mjs`, that listens on `127.0.0.1` and nowhere else. The README says what it keeps: "sessions, work-map events, and permissions and questions waiting for a reply". Concretely:

- the sessions, each as its mod last reported it;
- the events of each session's mind map (the newest 2,000);
- a chat of up to 200 entries per session;
- the prompts you dictated, queued until the session's mod takes them;
- the asks, which are the permissions and questions waiting for your answer.

There is exactly one hub per computer. When the port is taken, a second hub "exits quietly". When nobody has talked to it for a while, it quits by itself. You never start it or stop it: the mod does.

You can see it working with one command. Type `/mastermind` in a session. It answers "the hub is up at 127.0.0.1:47290" or says it is down and will start again at the next beat.

## How it works inside

### Who starts it

The hub has no installer and no service. The first session that needs it starts it. `ensureHub` in `hooks/hub.ts` checks `/health`; if the hub is not up and the system is Windows, it runs a PowerShell command that finds `node` and calls `Start-Process -WindowStyle Hidden`. The comment above `startHub` gives the reason: "a child of `$.process.spawn` dies with the mod", and the hub has to outlive the session that started it.

It then polls `/health` every 250 ms for up to 5 seconds. A session that cannot reach it gives up until its next 5-second beat, so a hub that is slow to start never holds a session up.

### The port and the token

`MASTERMIND_PORT` defaults to `47290`, and `0` takes a free one. The hub prints `listening <port>` once it is up. The token comes from `MASTERMIND_TOKEN`, set by whoever starts it. Without a token the hub "answers only /health": the README explains why, "an open hub would let any local program approve a permission".

The token is made once. `hubToken` in `hooks/hub.ts` keeps it in the mod's store, and the first session claims it with `ifVersion: 0`, so two sessions starting at once end up with the same token, not one each.

Once the hub listens, it writes `hub.json` (`{ port, token, pid }`) so the window can find it. The file goes to a temporary name first and is then renamed, so a reader never sees half a file. It lives in `%LOCALAPPDATA%\narsil-mastermind` unless `MASTERMIND_STATE_DIR` says otherwise, and the hub removes it at exit only while the `pid` in it is its own. The README's reasoning: the folder is the user's, so only they, and what runs as them, can read the token.

### Why the mod never sends the token

The token alone would be a risk. If the hub is not running, any local program can take port 47290 and wait for a session to send it the token. So the mod signs instead:

1. It makes a new 32-hex-digit nonce for each request.
2. It sends `x-mastermind-nonce` and `x-mastermind-sign`, the HMAC-SHA256 of `request`, the nonce, the method, the path and the body, under the token.
3. The hub's answer carries `x-mastermind-proof`, the HMAC of `response`, the nonce, the status and the body.
4. The mod takes the answer only when the proof matches.

An answer without the proof counts as "a hub that is down". The effect, in the README's words, is that "a program that holds the hub's port learns no token and cannot answer for the hub", so permissions and questions fall back to the usual prompt instead of being approved by an impostor. The window is the one client that still sends the token, to the port it reads from `hub.json`.

### The window's own key

A token is not enough to answer a permission. `hub.json` is readable by a session, so the hub asks for a second secret for anything only the window may do: `POST /window`, `/archives`, `/asks/<id>/reply`, and a session's `/prompts`, `/decisions`, `/stop` and `/choice` need an `x-mastermind-window` header with a key the window registered through `POST /window/key`. Without it they answer `403`. The hub keeps only the key's hash and forgets it when it quits.

The README is frank about the limit: this "raises the cost of an attack rather than closing it", since a program running as you can still decrypt the key or register one first.

### Small hardening rules

The server is short, so the rules are easy to read in the code and the tests:

- Only requests addressed to `127.0.0.1:<port>` or `localhost:<port>` are answered. Anything else gets `403`. This is the defense against DNS rebinding, where a website points its own name at 127.0.0.1.
- A body over 1 MB is refused with `413`, sent after the hub reads and drops the rest. A client that sends more than 8 MB past the limit, or for more than 5 seconds, is cut off.
- Everything but `/health` needs the token or a signature. `/health` itself says only that this is the hub, a hash of its folder and a hash of its code, never a path.
- Counts are capped: 50 queued prompts per session, 20 pending asks per session, 10 questions of 10 options each in one ask.
- A session that has been silent for an hour is dropped (`SESSION_FORGET_MS`), "long enough for one the app put to sleep".

### Restarting when the code changes

A hub left running keeps its old code after you update the plugin. Once a minute each session compares the hash `/health` gives with a hash of its own plugin folder's `hub/server.mjs` and `hub/registry.mjs`. If they differ, and the hub belongs to that same folder, it is told to quit with `POST /quit`, but only when no ask is pending, so a permission waiting for you is never lost. The next beat starts the new code. A hub from a different folder, such as a worktree tried with `--plugin-dir`, is left alone so two folders never take turns.

### The sessions list

The list that `GET /sessions` returns puts what needs you first. In the code, `PRIORITY` ranks `error`, then `waiting`, then `working`, then `done`, then `idle`, and newer comes first inside a rank. The window opens on the first one. Each session report replaces the previous one; the [next guide](/en/mods/mastermind/session-reports/) says what is in it.

### The endpoints, grouped

The README has the full table. By purpose:

| Purpose      | Requests                                                                       |
| ------------ | ------------------------------------------------------------------------------ |
| Liveness     | `GET /health`, `POST /quit`                                                    |
| Sessions     | `POST /sessions`, `GET /sessions`, `DELETE /sessions/<id>`                     |
| Map          | `POST /sessions/<id>/events`, `GET /events?since=<seq>`                        |
| Chat         | `POST` and `GET /sessions/<id>/chat`, `/chat/spoken`, `/chat/seed`, `/live`    |
| Prompts      | `POST`, `GET`, `DELETE` under `/sessions/<id>/prompts`, and `/queue`           |
| Asks         | `POST /asks`, `GET /asks`, `GET /asks/<id>?wait=<ms>`, `POST /asks/<id>/reply` |
| Window       | `POST /window/key`, `POST /window`, `GET /window`                              |
| Window picks | `/decisions`, `/stop`, `/choice`, `/archives`                                  |
| Commands     | `POST` and `GET /sessions/<id>/commands`                                       |

`GET /asks/<id>?wait=<ms>` is the one that makes waiting possible. The mod asks and then holds the request open until the ask settles, for at most 30 seconds (`MAX_WAIT_MS`); the mod simply asks again in rounds when it waits longer. That is how a permission can wait with no time limit while the window is open.

## Build it with Claude

The hub's pattern is worth building on its own: a tiny local server that refuses everything it cannot verify. Ask Claude for a cut-down version and judge it by what it refuses.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> Write `hub/server.mjs`, a Node server with no dependencies that listens only on `127.0.0.1` (port from `MY_PORT`, default 47291, `0` for a free one) and prints `listening <port>`. It keeps sessions in memory: `POST /sessions` takes `{ sessionId, status }` where `sessionId` matches `^local_[A-Za-z0-9-]{1,64}$` and `status` is one of `error`, `waiting`, `working`, `done`, `idle`; `GET /sessions` lists them with errors first, then waiting, working, done, idle. Rules: answer `GET /health` with no token, refuse every other request without an `x-my-token` header equal to `MY_TOKEN` (compare in constant time) and refuse all of them if no token is set; refuse any `Host` header that is not `127.0.0.1:<port>` or `localhost:<port>`; refuse bodies over 1 MB with 413; drop a session silent for an hour; quit after 60 seconds without an authorized request. Add tests with `node --test` that start the server on port 0 and check each rule.

### What to check in Claude's answer

1. It listens on `'127.0.0.1'`, not on all interfaces, and the `Host` header is checked.
2. Only `/health` answers without a token, and a server started without a token refuses everything else.
3. The token comparison does not leak timing: the author's `isSame` uses `timingSafeEqual` after checking both buffers have the same length.
4. The idle timer counts only authorized requests, so a stranger poking the port cannot keep the hub alive.
5. A second server on the same port exits quietly instead of crashing with a stack trace.

If a check fails, ask for the test first: "add a test that sends `Host: evil.example` and expects 403", then fix the code.

### How the author asked for it

This one is recorded. The project idea in `docs/project/PROJECT.md` (id `sa8v2t`, marked done) reads:

> "Hub local: un solo proceso por PC (como el servidor de narsil-pet) al que cada conversación reporta por el mod; la ventana Electron lo lee."

In English: a local hub, a single process per PC (like narsil-pet's server) that each conversation reports to through the mod; the Electron window reads it. And plan step 2:

> "Hub local: un proceso por PC en 127.0.0.1, siguiendo el patrón del servidor de narsil-pet; registro de sesiones, eventos, permisos pendientes y preguntas."

In English: a local hub, one process per PC on 127.0.0.1, following the pattern of narsil-pet's server; a registry of sessions, events, pending permissions and questions.

The task log `odd/tasks/mod-bridge.md` records the decision about the start, in its log entry L3 (an agent's note, not the author's words): "`$.process.spawn` cannot detach, so the hub starts through PowerShell `Start-Process` from `$.process.run`".

#### Reconstruction from the commit history

The hardening came later, as pull requests of their own. From `git log -- hub/ hooks/hub.ts` in narsil-mastermind:

- `2c4e857` (2026-12-03) "feat(hub): track sessions, map events and pending asks": the first hub.
- `4993317` (2026-12-03) "feat(hub): queue dictated prompts and track the window's beat".
- `f933412` (2026-12-09) "feat: restart the hub when its code on disk changes", then `9e71bd6` "check the hub's code off the beat and restart it once per version".
- `21bb12d` (2026-12-13) "fix: sign the mod's requests so a program on the hub's port gets no token and approves nothing".
- `9520878` (2026-12-13) "fix(hub): name the hub's folder on /health by a hash, not by its path".
- `ee740b3` (2026-12-13) "fix(hub): read and drop an oversized body before answering 413, so the client gets it".

## Reference code

These excerpts are quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). First, the token comparison and the check, from `hub/server.mjs`:

```js
// Compared in constant time, so the answer's timing does not give the secret away.
function isSame(sent, secret) {
  const a = Buffer.from(sent)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function hasToken(req) {
  const sent = req.headers['x-mastermind-token']
  return token !== '' && typeof sent === 'string' && isSame(sent, token)
}
```

The order of the checks in the request handler, also from `hub/server.mjs`:

```js
  if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, { error: 'forbidden' })
  ...
    nonce = await signedNonce(req)
    if (req.method === 'GET' && url.pathname === '/health') return send(200, { name: 'narsil-mastermind-hub', ok: true, ...CODE })
    if (nonce === undefined && !hasToken(req)) return send(403, { error: 'forbidden' })
    lastContact = Date.now()
```

Note that `lastContact` moves only after the request is authorized, which is the idle rule from the checklist above. And the signed request in `hooks/hub.ts`:

```ts
const headers: Record<string, string> = { 'x-mastermind-nonce': nonce, 'x-mastermind-sign': hmacSha256(token, `request\n${nonce}\n${method}\n${path}\n${body}`) }
...
if (proof !== hmacSha256(token, `response\n${nonce}\n${reply.status}\n${reply.text}`)) return { ok: false, status: 0, text: '' }
```

## Common mistakes and how to test it

- **Listening on `0.0.0.0` or `localhost` only.** Bind the explicit address `127.0.0.1`, and check the `Host` header too.
- **Sending the token to a port you did not verify.** Sign instead, and accept the answer only with the proof.
- **Counting unauthorized requests as activity.** A stray request would keep the hub alive forever. The test "requests without the token do not keep the hub alive" pins this.
- **Writing the state file in place.** A reader can see half of it. Write a temporary file and rename it.
- **Deleting someone else's state file.** The hub removes `hub.json` only while the `pid` inside is its own.
- **Restarting the hub with an ask pending.** The permission you were about to answer would be lost.

To test, the hub has its own suite: `node --test --test-timeout=8000 hub/server.test.mjs`. Test names worth reading: "everything but /health needs the token", "a request under another host name is turned away", "a signed request needs no token, and its answer proves the hub knows the token", "a body over the size limit is refused and the hub stays up", and "a hub started without a token refuses every protected request". For a quick check by hand with a real hub, run `/mastermind` and see the answer.

## Going further

- Read `hub/registry.mjs`: it is the part with no network at all, just the rules for what a report may contain (`SESSION_FIELDS`), which is why a malformed field is dropped and the session kept.
- Think about what the hub does not keep. Events and the live reply live in memory only, so a hub restart empties the map, and the mod rebuilds the chat from the conversation's own messages when the hub answers a report with `201`.
- The [next guide](/en/mods/mastermind/session-reports/) follows the other end of the wire: what a session says to the hub, and how often.

---
title: Vulnerabilities with OSV.dev
description: 'How the window audits the folder you are looking at against OSV.dev, lists known vulnerabilities in Warnings, and what package data leaves your computer.'
route: mastermind
order: 15
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: app/vulns/osv.cjs
  - repo: mastermind
    path: app/vulns/audit.cjs
  - repo: mastermind
    path: app/vulns/watch.cjs
  - repo: mastermind
    path: app/vulns/adapter.cjs
  - repo: mastermind
    path: app/vulns/ecosystems/index.cjs
  - repo: mastermind
    path: app/renderer/panels.js
  - repo: mastermind
    path: app/bridge.cjs
  - repo: mastermind
    path: app/main.cjs
  - repo: mastermind
    path: app/test/vulns-osv.test.mjs
  - repo: mastermind
    path: app/test/vulns-audit.test.mjs
  - repo: mastermind
    path: app/test/vulns-watch.test.mjs
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: odd/tasks/window-panels.md
---

## What it does

Each ecosystem has its own audit tool: `npm audit`, `pip-audit`, `cargo-audit`, `govulncheck`. Narsil Mastermind asks one place instead. The window reads the installed packages of the folder of the conversation you are looking at and asks [OSV.dev](https://osv.dev), the open database that gathers the advisories of GitHub, PyPI, Go, crates.io, RubyGems and others. It needs no key and no account.

The result is a list at the bottom of the **Warnings** panel, after the alerts and after `Para revisar` ("To review"), which holds the warnings Claude itself keeps:

```text
Vulnerabilidades · 2
left-pad-ish 1.0.2 (indirecta) · GHSA-xxxx-xxxx-xxxx · alta: Prototype pollution in parse(). Se corrige en 1.0.3.
yaml-example 6.0.1 · PYSEC-0000-00 · moderada: Unsafe load. Sin versión que la corrija.
```

The package names and identifiers above are invented. `Vulnerabilidades · 2` counts advisories, not packages. Each line reads: the package and version, `(indirecta)` ("indirect") when only a dependency installs it, the advisory's id, its severity (`crítica`, `alta`, `moderada`, `baja`, or `sin severidad` when there is none), a one-line summary, and `Se corrige en <version>.` ("Fixed in") or `Sin versión que la corrija.` ("No version fixes it."). Worst first.

When OSV cannot be reached, the section says so: `No se pudieron revisar: OSV responded <status>` ("Could not be checked").

The audit runs in the window's main process and shows one list. The rest of the window is in [the window](/en/mods/mastermind/the-window/), and the panel it lives in is in [plan and warnings](/en/mods/mastermind/plan-and-warnings/).

## How it works inside

The audit runs in the **window's main process**, not in the mod. It uses Node's own `fetch`, reads the folder's files from disk and lists them with `git`. The page never reaches OSV: it asks for the result through one call of the preload (`audit`), which takes only a session id and gives the folder the hub reported for that session.

### Which folder, and when

`app/vulns/watch.cjs` answers the page, which asks every second:

- The first time a folder is shown, an audit starts, and the page sees `scanning`.
- The last result is answered at once. A new audit starts only when the last one is older than **15 minutes**, and never two at a time for one folder.
- A folder is used only if it is on this machine, with a drive: never a network share, to whose server Windows would send your credentials.

### Which packages are asked about

`app/vulns/audit.cjs` finds the ecosystems a folder uses and lists the packages. The adapters, in order, are npm, PyPI, Go, Cargo, Pub, Maven (and Gradle), NuGet, RubyGems, SwiftPM and GitHub Actions. Where an adapter reads a lockfile, it lists **every installed package**, yours and your dependencies'. The README names `package-lock.json` for npm, and `uv.lock` and `poetry.lock` for PyPI. Where there is no lockfile, as in Maven and NuGet, the declared versions are used.

Two choices, both recorded in `odd/tasks/window-panels.md`:

- The audit does not stop at the root. This repository keeps its `package.json` in `app/`, so the window also reads **every folder below the root** that git lists with a manifest of its own, such as a workspace. It leaves out `node_modules`, `vendor` and test fixtures. A package installed in two folders is asked about once, and is direct if it is direct in either.
- The Gradle wrapper is left out: OSV has no ecosystem for it, and the code's comment says "one unknown name fails the whole batch".

The files are listed with `git ls-files`, run with `core.fsmonitor=false`. A repository's own configuration can name a program as its file monitor, and the audit must not run it. Nothing is written in the repository.

### One batched query

OSV's batch endpoint takes many questions in one POST. `batchBody` builds it, one query per package with its name, its ecosystem as OSV spells it (`npm`, `PyPI`, `Go`, `crates.io`, `Pub`, `Maven`, `NuGet`, `RubyGems`, `SwiftURL`, `GitHub Actions`) and its version. A Swift package is named by its URL with no scheme.

The batch goes in slices of 500, and each request has 30 seconds to answer. The batch returns only ids and their `modified` dates, so for each package with hits the audit fetches `https://api.osv.dev/v1/vulns/<id>`, eight at a time.

### The advisory cache

Advisories are kept while OSV says they have not changed: the audit fetches one again only if its `modified` date differs. The cache is an **in-memory `Map`** of the window process. It lives as long as the window is open.

### Severity, the fix and twins

These parts are pure functions in `app/vulns/osv.cjs`:

- **Severity.** `severityOf` reads the advisory's own word first (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`, where `medium` is read as moderate). Only without one does it compute a CVSS v3.0 or v3.1 base score from the vector with FIRST's formulas, and map it to the bands 9, 7 and 4. A CVSS 4.0 vector is skipped, and an advisory with only that is `sin severidad`.
- **The fix.** `fixedFor` collects the `fixed` versions of the advisory for this package, keeps the ones above the installed version, and takes the lowest.
- **Twins.** The same Python issue often exists as a GitHub advisory (`GHSA-…`) and a PyPA one (`PYSEC-…`) that alias each other. `mergeVulns` counts them once, keeps the GHSA one for its rating, and fills in what the kept one lacks.

### What is sent to OSV.dev, in plain words

Two kinds of request leave your computer:

- **The batch**: a POST to `api.osv.dev/v1/querybatch` with each package's name, ecosystem and version. That is the whole body.
- **The details**: a GET to `api.osv.dev/v1/vulns/<id>` for each advisory the batch named and the cache does not hold.

No file content, no path, no repository name and no code is sent. The README says it in one line: "no key, but the package names and versions do leave the PC". A list of names and versions is not nothing:

- It describes your stack, down to the transitive packages and their exact versions.
- The names can be private. An internal package such as `@acme/billing-core` has left the machine, even if OSV does not know it.
- Like any web request, OSV sees the address it comes from.

Nothing needs a key, so there is nothing to store or revoke here. The audit runs for the folder shown, so if package names are confidential in a project, do not show that folder's conversation in the window. The README does not describe a switch to turn the audit off.

## Build it with Claude

Ask Claude for the audit as a pure core and a thin shell. The shell reads files and fetches. The core builds the body and reads the answers, so tests need no network.

### A prompt you can use

The following prompt was written for this guide as a suggestion. It is not the author's prompt.

> In my Electron app `my-window`, add a vulnerabilities audit in the main process, in `vulns/`. A pure module builds the OSV batch body from a list of `{ name, version, ecosystem }` for npm and PyPI and reads the answer, and fetches `https://api.osv.dev/v1/vulns/<id>` for each id. Read packages from `package-lock.json` (every entry under `packages`, marking the ones not in `package.json` as indirect). Send the batch to `https://api.osv.dev/v1/querybatch` in slices of 500. Rate each advisory from `database_specific.severity` first; if absent, compute the CVSS v3.1 base score from its vector and use the bands 9, 7, 4. Merge advisories that alias each other, keeping the GHSA one, and show the lowest `fixed` version above the installed one. Keep advisories in a `Map` and fetch one again only when its `modified` changes. Audit a folder when first shown and again after 15 minutes, never two at a time. The page must not call OSV: expose only an `audit(sessionId)` call. Use only invented packages in the tests. Test the CVSS function against published scores, and the batch with a stubbed `fetch`.

### What to check in Claude's answer

1. The audit runs in the main process. The page has no network path to OSV.
2. Every installed package is asked, not only the declared ones, and indirect ones are marked.
3. The batch goes to `https://api.osv.dev/v1/querybatch` in slices of 500, never one request per package.
4. Severity is the advisory's own word first, and only then the CVSS score.
5. Twin advisories count once, and the fix is the lowest `fixed` version above the installed one.
6. The folder is checked to be local, and git runs without the repository's file monitor.
7. You can say exactly what leaves the machine: names, ecosystems and versions.

If a check fails, tell Claude what you see: "the same Python issue shows twice, once as GHSA and once as PYSEC".

### How the author asked for it

This one is recorded. `odd/tasks/window-panels.md` in narsil-mastermind keeps the author's message of 2026-12-05 as its log entry L1. The part about this feature reads:

> "en la seccion de warnings me vas a poner todas las vulnerabilidades del repositorio como las busca narsil-check"

In English: in the warnings section you will show me all the repository's vulnerabilities, the way narsil-check looks for them.

The log entry L2 records the answer when the plan was shown, which settles how much to port:

> "si adelante pero importa todo el modulo de vulnerabilidades de una vez"

In English: yes, go ahead, but import the whole vulnerabilities module at once. (The rest of that message is about what to do when the work ends and is not this feature's.) The spec S5 of the same file quotes both and states what it means: "port narsil-check's OSV.dev audit with every ecosystem it reads, into the window's main process, for the shown session's folder." S5 is the agent's wording, not the author's.

The log entry L3 (an agent note) records two results of the port: ten ecosystems with 41 tests, and the choice to also read folders below the root, since this repository keeps its `package.json` in `app/`.

#### Reconstruction from the commit history

- `1f897b8` (2026-12-05) "feat(vulns): port narsil-check's OSV.dev vulnerability audit, every ecosystem". It also audits folders below the root that git lists with a manifest (`app/package.json`), skipping `node_modules`, `vendor` and fixtures.
- `4db2530` (2026-12-05) "feat(app): Ideas and Brief left, live Plan and Warnings right, vulnerabilities in Warnings". It put the list in the panel.
- `1f72a95` (2026-12-13) "fix(app): list a session's files with git without the repository's file monitor". The `core.fsmonitor=false` rule.
- `4ff3052` (2026-12-13) "fix(app): use a session's folder only when it is on this machine". The local-folder rule.

## Reference code

These excerpts are quoted as is from [narsil-mastermind](https://github.com/davshn/narsil-mastermind) (MIT). Your own version may differ and still be right.

From `app/vulns/osv.cjs`, the batch size and the one ecosystem OSV does not know:

```js
const OSV_BATCH = 'https://api.osv.dev/v1/querybatch'
const OSV_VULN = 'https://api.osv.dev/v1/vulns/'
// OSV takes at most 1000 queries per batch.
const BATCH_SIZE = 500
```

```js
  // OSV has no such ecosystem, and one unknown name fails the whole batch.
  'gradle-wrapper': '',
```

From the same file, how twins merge:

```js
const names = new Set([v.id, ...v.aliases])
const twin = out.find((o) => names.has(o.id) || o.aliases.some((a) => names.has(a)))
```

From `app/vulns/audit.cjs`, the cache that skips an unchanged advisory:

```js
const key = `osv:${id}`
const cached = await cache.get(key)
if (cached && cached.modified === modified) return cached.advisory
```

And from `app/vulns/watch.cjs`, the interval:

```js
const EVERY_MS = 15 * 60 * 1000
```

## Common mistakes and how to test it

These come from the code and its tests:

- **One request per package.** A lockfile has hundreds of packages. Batch them.
- **One unknown ecosystem name in the batch.** It fails the whole batch. Leave out what OSV does not know.
- **Only the declared packages.** Most advisories are on transitive ones. Read the lockfile where there is one.
- **Trusting a stored score.** Advisories often carry only a vector. Compute the score and test it against published scores.
- **Counting twins twice.** GHSA and PYSEC alias each other. Merge by aliases.
- **"Fixed in" as the first `fixed` event.** An advisory can have several ranges. Take the lowest above what is installed.
- **Running a repository's file monitor.** Listing files with plain `git` can run a program the repository names. Turn `core.fsmonitor` off.
- **Auditing a network path.** Windows would send your credentials to its server. Check that the folder is local.
- **Forgetting what the request reveals.** Package names can be private. Say what is sent.

To test, `node --test --test-timeout=8000 app/test/*.test.mjs` runs the audit's tests. In `vulns-osv.test.mjs`, "severityOf prefers the advisory own rating, in GitHub words or in the affected entries", "the severity bands are 9 critical, 7 high, 4 moderate, above 0 low" and "mergeVulns counts one issue under two ids once, keeps the GHSA, fills what it lacks and sorts worst first". In `vulns-audit.test.mjs`, "more than 500 packages go in chunks of 500, each answer matched to its own package", "a second audit reuses the cached advisories while OSV says they have not changed, and fetches the one that did", "a failed batch is an error with the reason, whether OSV answers badly or the request fails" and "listing a repository's files runs no program its own configuration names as a file monitor". In `vulns-watch.test.mjs`, "a result older than the interval is shown while a new audit runs, and replaced when it ends".

## Going further

- Score `CVSS:4.0/` vectors too. Its formula is different and longer, and a test against published scores is essential.
- Let the person exclude private scopes from the batch, or turn the audit off for a folder. The README describes neither.
- Keep the advisory cache on disk so a restart of the window does not fetch them all again.
- The panel that shows the list, and Claude's own warnings above it: [plan and warnings](/en/mods/mastermind/plan-and-warnings/).
- The other things that leave your computer, and which key each one needs: [keys and privacy](/en/mods/mastermind/keys-and-privacy/).

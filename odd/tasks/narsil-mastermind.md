# Narsil Workshop — Narsil Mastermind replaces the retired mods

Objective: rebuild the site around Narsil Mastermind, remove narsil-pet, narsil-check and narsil-boss paths and references, and move the desk bot out to Anduril. Branch: `feat/narsil-mastermind`. Delivery: `single-pr` (owner's working agreement: one task, one branch, one pull request). Test runner: Vitest (`pnpm test:cov`), Playwright (`pnpm e2e`).

## Specs

- S1. Narsil Mastermind replaces the mods on the site (owner, 2026-12-14): "reemplaza los mods de narsil, elimine narsil check, narsil boss y narsil pet en favor narsil mastermind que ahora tiene todas las funcionalidades de estas, re hagamos toda la web con la informacion de lo que hace narsil mastermind y elimina las referencias a los mods que eliminamos".
- S2. The desk bot leaves the site (owner, 2026-12-14): "ademas toda la parte del bot ya no va ahi ya que es otro mod diferente llamado anduril si quieres mencionalo y di que ira en anduril.davshn.tech (estara ahi a futuro)". Anduril is mentioned as plain text, with no link, since the address is not live yet.
- S3. The Android and Watch paths stay (owner: "dejalas estas aun funcionan"), and their guides keep naming narsil-pet as the source of their data (owner: "Siguen con narsil-pet"). Their links to deleted `/mods/pet/*` guides point to the narsil-pet repository instead.
- S4. A new path at `/[locale]/mods/mastermind/` teaches Narsil Mastermind step by step in five locales, in the template of the other paths, with sources from `davshn/narsil-mastermind` (MIT). Every claim is checked against `E:\Proyectos\narsil-mastermind` (README, hooks, hub, app); "How the author asked for it" quotes only recorded requests (its `docs/project/PROJECT.md`, `odd/tasks/`, commit history).
- S5. Removed: the `pet`, `check` and `bot` paths, their stage diagrams, the bot map, the `semver`, `priority`, `context` and `bot-config` tools, the narsil-pet and narsil-check repository entries and screenshots. Old URLs redirect: `mods/pet/*` and `mods/check/*` to `mods/mastermind/`, `bot/*` and removed tools to the home page or the tools index.
- S6. Kept and reworded for Mastermind: the home page, the mod fundamentals path (examples from Mastermind's mod), the `xp` and `cache` tools, meta, footer license, support page, `llms.txt`, README and CLAUDE.md.

## Tasks

| ID  | Specs      | Route                                      | Status                     | Commit |
| --- | ---------- | ------------------------------------------ | -------------------------- | ------ |
| T1  | S5         | inline                                     | done                       | branch |
| T2  | S4, S6     | inline (route, i18n, home, tools)          | done (en)                  | branch |
| T3  | S4         | delegated (4 parallel writers, English)    | done, cleanup pass running | branch |
| T4  | S6         | delegated (1 writer, fundamentals English) | done                       | branch |
| T5  | S4, S6, S3 | delegated (4 parallel writers, locales)    | pending                    |        |
| T6  | S3         | inline (Android and Watch links)           | done (en)                  | branch |
| T7  | S1-S6      | inline (docs, tests, checks)               | pending                    |        |

## Log

- L1 (2026-12-14, owner): "reemplaza los mods de narsil, elimine narsil check, narsil boss y narsil pet en favor narsil mastermind que ahora tiene todas las funcionalidades de estas, re hagamos toda la web con la informacion de lo que hace narsil mastermind y elimina las referencias a los mods que eliminamos, ademas toda la parte del bot ya no va ahi ya que es otro mod diferente llamado anduril si quieres mencionalo y di que ira en anduril.davshn.tech (estara ahi a futuro)"
- L2 (2026-12-14): verified that narsil-android and narsil-watch read the state narsil-pet publishes on ntfy.sh; Mastermind publishes nothing there. Owner: "dejalas estas aun funcionan", then "Siguen con narsil-pet".
- L3: Writer route evidence: T3 and T5 are independent units with disjoint files (one guide group or one locale each), several minutes of work each, launched together.
- L4: English writers returned 17 Mastermind guides (181-234 lines) and the reworded fundamentals. The new guides named the retired mods about 65 times as provenance; per S1 a cleanup pass removes narrative mentions and keeps verbatim recorded quotes, commit titles and quoted code. Kept on purpose: narsil-pet as the data source of the Android and Watch guides (S3), and as the source of the Narsil art and the XP and cache tool logic (license rows).

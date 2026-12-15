# CLAUDE.md

Narsil Workshop: a free, static, multilingual site (English, Spanish, Italian, French, and Brazilian Portuguese) that teaches, step by step, how to build Claude Code mods and Narsil Mastermind (`davshn/narsil-mastermind`), a voice assistant for Claude Code: a mod in every session, a local hub, and a window with a live map of Claude's work, projects, an orchestrator, and approvals by voice. Experimental paths cover Narsil for Android and Narsil Watch, which still read the state narsil-pet publishes. The Narsil desk bot moved to Anduril (anduril.davshn.tech; the home page links to its `/<locale>/bot/` guides through `src/utils/anduril.ts`) and is not on this site. Built on landingTemplate: **Astro 7**, **TypeScript**, **Tailwind CSS v4**, managed with **pnpm**. There is no backend, no analytics, and the site never asks for tokens, topics, or keys.

Reference docs: `README.md` (setup, i18n, styling tokens, SEO, CI, and testing details) and `odd/tasks/narsil-workshop.md` (specs, tasks, and log).

## Project Context Files

Read these before working on the project:

| File                                                           | What it explains                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `README.md`                                                    | Features, architecture, components, i18n, styling, SEO, CI, and testing |
| `CLAUDE.md`                                                    | Code rules, checks, hooks, and CI                                       |
| `package.json`                                                 | Scripts, engines, and dependencies                                      |
| `.github/workflows/quality.yml`                                | CI jobs: `changes`, `quality`, and `Merge gate`                         |
| `.husky/` and `.lintstagedrc.json`                             | Pre-commit, commit-msg, and pre-push hooks                              |
| `eslint.config.mjs`, `eslint.common.mjs`, `eslint.landing.mjs` | ESLint rules                                                            |
| `.prettierrc`                                                  | Formatting rules                                                        |
| `vitest.config.ts`, `playwright.config.ts`                     | Unit, coverage, and e2e test setup                                      |
| `lighthouserc.json`                                            | Lighthouse CI thresholds                                                |
| `sonar-project.properties`                                     | SonarQube Cloud analysis and Quality Gate settings                      |
| `astro.config.mjs`, `tsconfig.json`                            | Astro integrations and TypeScript path aliases                          |
| `src/i18n/` and `src/styles/global.css`                        | Translation contract and design tokens                                  |
| `.env.example`                                                 | Environment variables                                                   |

## Commands

```bash
pnpm dev            # dev server at http://localhost:4321
pnpm typecheck      # astro sync, then tsc --noEmit
pnpm lint:check     # ESLint (strict, see below)
pnpm lint:fix       # ESLint autofix
pnpm format:check   # Prettier check
pnpm test           # Vitest, single pass
pnpm test:cov       # Vitest with coverage, fails below 80%
pnpm e2e            # Playwright (all browsers)
pnpm build          # production build
pnpm check          # format + typecheck + lint + test + build
```

## Architecture

- `src/pages/` — file-based routing only. Thin route adapters; their logic lives in `src/utils/`. Never put spec files here (a spec would become a route).
- `src/pages/[locale]/` — home (`index.astro`) and `support.astro`. Guides live in `mods/` (fundamentals) and `mods/mastermind/`, and the experimental `android/` and `watch/` paths; tools in `tools/`. `vercel.json` redirects old URLs: `/mods/claude/*` to `android/`, `/mods/pet/*` and `/mods/check/*` to `mods/mastermind/`, `/bot/*` to the home page, and removed tools to `tools/`.
- `src/layouts/BaseLayout.astro` — document shell: meta, Open Graph, `hreflang`, JSON-LD, analytics, landmarks. `src/layouts/SiteLayout.astro` adds the header navigation, language selector, theme toggle, and footer (coffee button and Anthropic trademark notice).
- `src/components/ui/` — reusable primitives, one folder each (`Button/Button.astro`, `button.css`, `button.spec.ts`).
- `src/components/sections/` — landing blocks (Hero, Features, Header, Footer) and `LanguageSelector` (a JavaScript-free `<details>` disclosure, rendered in the header bar and in the mobile menu). `src/components/layout/` — structural chrome.
- `src/i18n/` — locales and their metadata in `index.ts`: `locales` (`en`, `es`, `it`, `fr`, `pt`; the code is the URL prefix), `languageTags` (BCP 47 tag for `<html lang>`, `hreflang`, and the sitemap; `pt` is `pt-BR`), `ogLocales`, and `localeNames`. The `TranslationShape` contract has one file per locale in `locales/`; the path stage diagrams take their copy from one file per locale in `diagrams/`, and `src/utils/path-stages.ts` maps each stage to its first guide. A new key is added to all five locales, and `src/i18n/spec/` checks key parity and empty strings.
- `src/content/` — reserved for Astro Content Collections; empty by default.
- `src/seo/` — JSON-LD builders. `src/utils/` — pure TS helpers (no DOM, no Astro runtime).
- `src/styles/` — `global.css` holds `@theme` tokens; `theme.ts` mirrors them as TS constants.
- `e2e/` — Playwright tests, including axe accessibility checks.

## Code Rules

- Styling priority: design tokens in `@theme` → semantic classes with `@apply` → short utilities → arbitrary values only as a last resort.
- No `console.log` or `debugger` in committed source; the pre-commit hook rejects them.
- Functional comments in this repository: `// @vitest-environment`, `// @ts-check`, `eslint-disable` directives, shebangs, and `# vX.Y.Z` tags on SHA-pinned actions. Explanatory comments are allowed only on the dependency overrides in `pnpm-workspace.yaml` (why each override exists and when to remove it) and in the variable descriptions in `.env.example`.
- Staged files are scanned with secretlint before commit, and every `.env*` file except `.env.example` is git-ignored; never commit real credentials.
- Staged files over 1 MB are rejected; optimize assets and serve images through `<ResponsiveImage />`.
- Component behavior goes in a typed module next to the component (`<script src="./file.ts"></script>`), with its own spec; Astro bundles it and runs it once per page. Use `<InlineScript code={...} />` only for code that must run inline (pre-paint theme, root redirect, analytics), so its hash enters the Content Security Policy; a plain `<script is:inline>` or `<script set:html>` is blocked in production builds.
- Accessibility is required: semantic landmarks, visible focus, keyboard navigation, reduced-motion support.
- Data is rendered only as text. ESLint rejects `innerHTML`, `outerHTML`, `insertAdjacentHTML`, and `dangerouslySetInnerHTML` in source (spec files and the `src/test-*.ts` helpers are exempt); use `textContent`, `replaceChildren()`, and DOM nodes instead.
- The CSP also sets `default-src 'self'`, `frame-src 'none'`, `connect-src 'self'`, and `form-action 'self'`, so images, fonts, and media load from this site only. `vercel.json` repeats `object-src`, `base-uri`, `form-action`, and `frame-ancestors` as a response header; the script hashes stay in the page's `<meta>` policy. Ship without analytics: leave every `PUBLIC_ANALYTICS_*` variable empty; enabling one needs an owner decision and a CSP change.
- The coffee button points to `https://ko-fi.com/davshn` (`DEFAULT_DONATION_URL` in `src/utils/donation.ts`); `PUBLIC_DONATION_URL` (https only) overrides it, and a non-https value hides the button. The support page links to the developer profile, GitHub, and LinkedIn in `src/utils/developer.ts` and to the repositories in `src/utils/repositories.ts`.
- Scope limits: the site is educational. Examples use synthetic data only (invented ntfy topics, clearly fake tokens, example repositories). The site never asks for or stores real tokens, topics, or keys; any tool that accepts one processes it in the browser only and never puts it in a link. Every guide that uses a token explains the minimum permission, where to store it, and how to revoke it. Code quoted from Narsil Mastermind (MIT), narsil-pet, or the apps carries attribution and a link to its repository.
- Before documenting any mod API call (`$.ui.*`, `$.store.*`, and so on), check it against the `plugin-authoring` skill or the real code of the mods; never invent the API.
- UI copy, test names, assertion messages, and hook output are written in English too. Only locale files (`src/i18n/locales/` and `src/i18n/diagrams/`) and test data that exercises localized labels use other languages.

## Testing

- Tests for pure logic (`utils`, `i18n`, `seo`, `styles`) live in a colocated `spec/` folder; component tests sit next to the component (`Button/button.spec.ts`) and render real markup through `render()` in `src/test-render.ts`.
- **Coverage must stay at 80% or higher** for lines, statements, functions, and branches (`pnpm test:cov`). The same threshold is enforced by CI and the SonarCloud quality gate. New code ships with its tests.

## Checks, Hooks, and CI

Workflow rules (plan, git, pull requests, reviews) live in the owner's working agreement: E:Proyectos
arsil-bossCLAUDE.md, section "The owner's working agreement".

- **Checks to pass before every push:**
  ```bash
  pnpm typecheck
  pnpm lint:check
  pnpm test:cov
  ```
  The ESLint rules are very strict (`eslint-config-love`, type-checked rules, `import-x/no-cycle`). The pre-push hook runs typecheck, tests, and build, but **not** lint or coverage, so those must be checked manually; CI fails otherwise.
- The `commit-msg` hook validates Conventional Commits: `type(scope): description`, with type one of `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`.
- **CI runs on a PR only with the `ready-for-review` label.** The owner adds the label manually when the PR is ready; that triggers the `quality` job. PRs that only touch root-level Markdown files or `docs/` skip `quality` and pass without the label. `Merge gate` is the only required status check: it fails without the label or when `quality` does not succeed, and it removes the label when `quality` fails. Fix the problem, push, and tell the owner the PR is ready for the label again.

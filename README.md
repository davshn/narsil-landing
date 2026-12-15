# Narsil Workshop

![Narsil Workshop: build Narsil Mastermind with Claude](public/og/home.png)

A free, static, multilingual site that teaches, step by step, how to build Claude Code mods and [Narsil Mastermind](https://github.com/davshn/narsil-mastermind) with Claude: a voice assistant for Claude Code with a mod in every session, a local hub, and a window with a live map of Claude’s work, projects, an orchestrator, and permissions you approve by voice. Two experimental paths cover [Narsil for Android](https://github.com/davshn/narsil-android) and [Narsil Watch](https://github.com/davshn/narsil-watch). The Narsil desk bot moved to Anduril, a separate mod whose guides live at [anduril.davshn.tech](https://anduril.davshn.tech); the home page links to them.

Built on [landingTemplate](https://github.com/davshn/landingTemplate): **Astro 7**, **TypeScript**, **Tailwind CSS v4**, managed with **pnpm**. There is no backend and no analytics, and the site never asks for tokens or keys.

> Claude and Claude Code are trademarks of Anthropic, PBC. This project is not affiliated with or endorsed by Anthropic.

## Getting started

Requires Node.js `>=22.23.4` and pnpm.

```bash
pnpm install
pnpm dev
```

Open `http://localhost:4321`. The root `/` redirects to the browser's preferred locale.

## Environment variables

All optional. Configure them in `.env` (copy from `.env.example`).

| Variable              | Purpose                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL`     | Production URL for canonical links, `hreflang`, Open Graph, and the sitemap               |
| `PUBLIC_DONATION_URL` | Overrides the coffee button link (`https://ko-fi.com/davshn`); a non-https value hides it |
| `PUBLIC_ANALYTICS_*`  | Leave empty: the site ships without analytics, and the CSP sets `connect-src 'self'`      |

## Structure

```text
src/
  pages/[locale]/     index.astro (home), support.astro, mods/ (fundamentals and mastermind/), android/, and watch/ guides, and tools/
  layouts/            BaseLayout (document shell), SiteLayout (header, language selector, footer), and GuideLayout
                      (path sidebar from 1024 px, "on this page" table of contents from 1280 px, both folded above the text on phones)
  components/         ui/ primitives, sections/ (Hero, PathCards, NarsilStates, Showcase with tabs, Features, Header, Footer, LanguageSelector), guide/ (GuidePathList, GuideToc, GuideCurriculum, PathStages, GuideDots), tools/ (Preact islands)
  i18n/               en, es, it, fr, pt (pt-BR) and the TranslationShape contract
  tools/logic/        rules adapted from Narsil for the XP and cache tools (GPL-3.0-or-later)
  utils/              donation, developer, repositories, CSP and URL helpers
odd/tasks/            feature documents (specs, tasks, and log)
```

## Open Graph images

Each path has its own 1200 × 630 image in `public/og/` (`home`, `mods`, `mastermind`, `tools`), and `src/utils/og-image.ts` picks it from the page path. To regenerate them from the Narsil art of [narsil-mastermind](https://github.com/davshn/narsil-mastermind):

```bash
pnpm og:images <narsil-mastermind>/assets/narsil
```

## Locales

`en` (default), `es`, `it`, `fr`, and `pt` (`pt-BR`). Every locale implements `TranslationShape`; the specs in `src/i18n/spec/` check key parity and empty strings.

## Quality

```bash
pnpm typecheck
pnpm lint:check
pnpm test:cov      # fails below 80% coverage
pnpm e2e           # Playwright with axe and CSP checks
pnpm build
pnpm lighthouse
```

CI (`.github/workflows/quality.yml`) runs on a pull request only after the owner adds the `ready-for-review` label; `Merge gate` is the required check.

## Roadmap

1. Base: five locales, layout, home, support, coffee button, and CI.
2. Mod fundamentals and the guide content collection.
3. Path 1: Narsil Mastermind (it replaced the status pet, review panel, and desk bot paths).
4. Interactive tools.
5. Experimental paths: Narsil for Android (`davshn/narsil-android`) and Narsil Watch (`davshn/narsil-watch`).
6. SEO and polish.

## License

- Site code and example code written for the guides: MIT, see [`LICENSE`](LICENSE).
- Guide text: CC BY-SA 4.0.
- Code quoted or adapted from Narsil and Narsil Watch, including the tool logic in `src/tools/logic/`: GPL-3.0-or-later, the license of those projects.
- Code quoted from Narsil Mastermind and Narsil for Android: MIT, the license of those projects.

[`LICENSE-CONTENT.md`](LICENSE-CONTENT.md) says which material is which. This is not legal advice.

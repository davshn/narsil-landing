---
title: 'Reusing Narsil code: the MIT license'
description: Narsil Mastermind is licensed MIT. What that means when you study, change, or share code taken from it, and the notices you must keep.
route: mods
order: 5
updated: 2026-12-14
verifiedWith: 2.1.332
sources:
  - repo: mastermind
    path: LICENSE
  - repo: mastermind
    path: .claude-plugin/plugin.json
  - repo: mastermind
    path: README.md
  - repo: mastermind
    path: hooks/map/LICENSE-lot-map.txt
  - repo: mastermind
    path: hooks/map/classify.ts
---

## What it does

Narsil Mastermind is open source, and the guides on this site quote and adapt its code. When you ask Claude to build a mod based on these guides, the result may include code taken from it. This guide explains, in plain terms, what its license lets you do with that code and what it asks of you when you pass it on.

This is not legal advice. It summarizes the license text that ships with the mod. For a decision that matters, read the full license and ask a lawyer.

## How it works inside

Narsil Mastermind is licensed under the MIT License:

- `plugin.json` sets `"license": "MIT"`.
- The repository's `LICENSE` file is the MIT License, "Copyright (c) 2026 Davshn".
- The README ends with a License section that points to that file.

The license grants permission, free of charge, to use, copy, modify, merge, publish, distribute, sublicense and sell copies of the software. It attaches one condition and one disclaimer:

| Part               | What the MIT License says                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| The condition      | "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software."           |
| The disclaimer     | The software is provided "as is", without warranty of any kind, and the authors are not liable for claims or damages arising from its use. |
| What it leaves out | No duty to publish your own source, no duty to keep the same license for your changes, and no duty to say what you changed.                |

So, unlike a copyleft license, MIT lets you take code into a mod of your own, keep it private or publish it under another license, as long as the copyright notice and the permission notice travel with the code you took.

Narsil Mastermind itself carries code from another MIT project. Its mind map's classification rules are ported from [lot-map](https://github.com/alexeyw/lot-map), "Copyright (c) 2026 Aleksei Volodin". The notice is kept in `hooks/map/LICENSE-lot-map.txt` (and a copy in `app/renderer/map/`), and the files that carry that code say so in their headers; `hooks/map/classify.ts` begins with "Ported from lot-map's hooks/classify.ts" and the project's address. That is the practice this guide teaches: the notice of the original author stays with the code.

The other Narsil projects use other licenses. Narsil for Android is also MIT. Narsil Watch is GPL v3 (its `LICENSE` is the GNU General Public License, version 3): code taken from it must be shared under the GPL v3 if you convey it, which is a stricter condition than the one in this guide. Check the `LICENSE` file of any project before you take code from it.

## Build it with Claude

Preparing a mod for sharing is a good job for Claude: it is careful, repetitive work. Ask:

> My Claude Code mod `my-band` includes code adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind), which is licensed MIT. Prepare it for sharing: add a `LICENSE` file with the MIT text and my own copyright line, plus the copyright line and permission notice of the original; set `"license"` in `.claude-plugin/plugin.json`; and at the top of every file with code from Narsil Mastermind, add a comment naming the original repository and file and the license. Keep any notices that were already there. Then run `claude plugin validate` and tell me whether it still reports `LICENSE_MISSING`.

When Claude answers, check:

1. The original notice is present: "Copyright (c) 2026 Davshn" and the permission notice, copied from the `LICENSE` of Narsil Mastermind, not written from memory.
2. `plugin.json` names the license of your mod.
3. Each adapted file names its source.
4. `claude plugin validate` no longer reports `LICENSE_MISSING`.

Claude can write the notices, but the decision to share, and how, is yours. Neither Claude nor this guide gives legal advice.

## What each step means

The steps below explain why each change is needed, so you can check Claude's work and explain it to others.

### 1. Keep the notice

The one condition of the MIT License is that the copyright notice and the permission notice stay with copies and with substantial portions of the code. Put both in your `LICENSE` file, under your own line if you also hold a copyright:

```text
MIT License

Copyright (c) 2026 Davshn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, ...
```

Copy the whole text from the `LICENSE` of the repository, from the first line to the last. The excerpt above is shortened here only to save space.

### 2. Set the license in your manifest

```json
{
  "name": "my-band",
  "version": "0.1.0",
  "description": "A status band adapted from Narsil Mastermind",
  "license": "MIT"
}
```

The license of your mod may differ from MIT. Whatever you choose, the notice of the original stays with the code you took.

### 3. Mark what you took

Name the source near the code. A header like this one covers attribution and the link to the repository; it is the same form that `hooks/map/classify.ts` uses for its own source:

```ts
// Adapted from Narsil Mastermind (https://github.com/davshn/narsil-mastermind, MIT,
// Copyright (c) 2026 Davshn), hooks/register.tsx. Renamed the band and removed the hub.
```

The MIT License does not require you to describe your changes, but saying what you changed helps whoever reads the file after you. Keep any notices that were already in the files you copied. If a file you copy already carries a notice from another author, as the files of the mind map do, that notice stays too.

### 4. Check what you did not write

Narsil Mastermind carries code from other authors, and their notices travel with it. Before you copy a file, read its header and look for a `LICENSE-*.txt` beside it. Copy that notice together with the code.

## Common mistakes and how to test it

- **Shipping without a license file.** `claude plugin validate` reports `LICENSE_MISSING` among the plugin directory checks when there is no `LICENSE` file and no `license` in `plugin.json`. Run it before you share.
- **Dropping the notice.** Removing the copyright line or the permission text of the original is the one thing the MIT License does not allow.
- **Missing a third-party notice.** A file taken from Narsil Mastermind may itself carry code from someone else. Read its header.
- **Mixing licenses without looking.** Narsil Watch is GPL v3, and its code does not follow the rules of this guide.
- **Treating a summary as the license.** Copy the text from the repository; do not paraphrase it.

Before you share, check that your folder has the license text with the original notice, that `plugin.json` names the license, and that each adapted file says where it came from.

## Going further

Read the `LICENSE` file of Narsil Mastermind: it is short, and it is the only text that counts. The README's License section ends the document with a single link to it. The guides on this site follow the same practice: every snippet adapted from Narsil Mastermind names its repository and file, and each guide lists those files under its sources.

Whether a mod you write from scratch, after reading Narsil's code, counts as a work based on it is a legal question this guide does not answer.

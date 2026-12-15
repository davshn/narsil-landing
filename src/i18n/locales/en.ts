import { enDiagrams } from '../diagrams/en'

import type { TranslationShape } from '../index'

export const en: TranslationShape = {
  meta: {
    siteName: 'Narsil Workshop',
    title:
      'Narsil Workshop — build Narsil Mastermind, a voice assistant for Claude Code, with Claude',
    description:
      'Free, step-by-step guides to build Claude Code mods with Claude, and Narsil Mastermind: a window with a live map of Claude’s work, a local hub, projects, an orchestrator, and approvals by voice.',
  },
  common: {
    skipToContent: 'Skip to content',
    toggleTheme: 'Toggle theme',
    language: 'Language',
    mainNavigation: 'Main navigation',
  },
  nav: {
    mods: 'Mod fundamentals',
    routes: 'Learning paths',
    tools: 'Tools',
    support: 'Support the project',
  },
  footer: {
    description:
      'Free guides to build Claude Code mods and Narsil Mastermind with Claude, and to understand what you built.',
    donate: 'Buy me a coffee',
    support: 'Free, with no ads and no sign-up.',
    trademark:
      'Claude and Claude Code are trademarks of Anthropic, PBC. This project is not affiliated with or endorsed by Anthropic.',
    privacy: 'This site has no analytics and never asks for your tokens or keys.',
    license:
      'Site code and example code: MIT. Guide text: CC BY-SA 4.0. Code quoted from Narsil Mastermind and Narsil for Android: MIT; from Narsil and Narsil Watch: GPL-3.0-or-later.',
  },
  home: {
    headline: 'Build Narsil Mastermind, a voice assistant for Claude Code, step by step',
    subheadline:
      'Learn how Narsil Mastermind works and build it with Claude: a mod in every session, a local hub, and a window with a live map of Claude’s work, your projects, an orchestrator, and permissions you approve by voice.',
    cta: 'See the learning paths',
    fundamentalsCta: 'Start with the fundamentals',
    heroAlt: 'Narsil, a small sea dragon, waving hello',
    states: {
      title: 'What Narsil tells you at a glance',
      subtitle:
        'Every conversation in the window has its own state and color, and Narsil acts out the one you are looking at, so you know what Claude is doing without reading the terminal.',
      items: [
        { label: 'Working', text: 'Claude is reading, editing, or running commands.' },
        { label: 'Needs you', text: 'Claude asked a question or is waiting for a permission.' },
        { label: 'Done', text: 'The turn ended. Time to review what changed.' },
        { label: 'Error', text: 'A tool failed or the turn stopped with an error.' },
      ],
    },
    showcase: {
      title: 'Narsil on your desk, your phone and your wrist',
      subtitle:
        'The Narsil Mastermind window follows Claude on your computer. Two experimental apps bring Narsil to your phone and your wrist, with the state the Narsil mod publishes on your private ntfy.sh topic.',
      items: [
        {
          title: 'Narsil Mastermind',
          text: 'The window on your computer: the live map of Claude’s work with Narsil at its core, Brief and Ideas on the left, Conversaciones, Plan and Warnings on the right, and the chat below it, with the microphone to dictate and the speaker for her voice.',
          alt: 'The Narsil Mastermind window with no sessions open: the map’s ten stations around Narsil at the top of the centre, the Brief and Ideas panels on the left, Conversaciones, Plan and Warnings on the right, and the chat with its message box below.',
        },
        {
          title: 'Narsil for Android',
          text: 'An experimental app that brings claude.ai and Narsil together on Android: in the side menu, her level, your usage limits, and the ntfy messages of the day; above the message box, the state of the open conversation; and her alerts as notifications, even with the app closed.',
          alt: 'The claude.ai side menu on an Android phone with the Narsil block: the level, the 5-hour and weekly limits, and the ntfy messages of the day. Personal details are blurred.',
          detailAlt:
            'A conversation on claude.ai on an Android phone: above the message box, the Narsil band shows the state TRABAJANDO (working), the context at 80 %, the cache at 60 min, and the last event, Usando Bash (using Bash). The conversation is blurred.',
        },
        {
          title: 'Narsil Watch',
          text: 'An experimental Wear OS app: Narsil at her level, your Claude limits with their reset, and below them every open conversation with its state. A tile and a complication bring the same limits to the watch face.',
          alt: 'The Narsil Watch app on a round Wear OS screen: Narsil at level 28 with 130 of 2800 XP, and Claude’s limits, the 5-hour one at 1 % with its reset time and the weekly one at 5 %.',
        },
      ],
      note: 'The window capture is real, taken with no sessions open. The phone and watch captures are real, with personal details blurred. Narsil art comes from davshn/narsil-pet (GPL v3); her loops are made in davshn/narsil-mastermind.',
    },
    aboutTitle: 'What is Narsil Mastermind?',
    about: [
      'Narsil Mastermind is a voice assistant for Claude Code, for one person on Windows. A mod runs in every Claude Code session and reports to a small hub on your own computer, and one window shows it all: a live map of Claude’s work with Narsil at its core, the chat, your projects, the plan, warnings, vulnerabilities, and a card for every permission or question waiting for you. Say “Narsil” to dictate, and “Confirmo” to approve what it just read aloud.',
      'Here you will not just install it: you will build your own version together with Claude. Each guide explains one part in plain words, gives you a prompt to ask Claude for it, and shows you how to check that what Claude built is right. The code is there to read and compare, not to copy.',
    ],
    repoCta: 'See {repo} on GitHub',
    routesTitle: 'Three learning paths',
    routes: [
      {
        title: 'Narsil Mastermind',
        description:
          'Build a voice assistant for Claude Code with Claude: a mod in every session, a local hub, a window with a live mind map, chat and panels, projects, an orchestrator, vulnerabilities, Narsil’s levels and moods, and permissions you approve by voice.',
      },
      {
        title: 'Narsil for Android',
        description:
          'Experimental: see how the app that brings claude.ai and Narsil’s alerts together on your phone is built: a WebView with the conversation band, the side menu with your limits, Narsil’s colors, native alerts from ntfy, and encryption.',
      },
      {
        title: 'Narsil Watch',
        description:
          'Experimental: see how the Wear OS app that puts your Claude limits and open conversations on your wrist is built: the state it reads from ntfy, a tile with two rings, a complication, and the app.',
      },
    ],
    guide: {
      hello:
        "Hi! I'm Narsil. I live at the heart of your Mastermind window and tell you what Claude is doing. Today you build me.",
      statusDetail: 'editing src/hooks.ts',
      startText:
        'The three files of a mod, its hooks, and the $ object: the base of every prompt that follows.',
      routes:
        'Start with the fundamentals. Then pick where we go next: the paths work in any order.',
      showcase: 'You can build these too, with Claude, one guide at a time.',
    },
    apps: {
      badge: 'Experimental',
      title: 'Narsil on your phone and on your wrist',
      text: 'Narsil also leaves the computer. Two open source apps read what the Narsil mod publishes on your private ntfy.sh topic, so you can follow Claude while you are away from the desk.',
      android: {
        title: 'Narsil for Android',
        text: 'claude.ai inside an app, in Narsil’s colors, with her band above the message box and your limits in the side menu. Her alerts arrive as native notifications, even with the app closed, and can be encrypted with a key only your PC and your phone have.',
        cta: 'How the Android app is built',
      },
      watch: {
        title: 'Narsil Watch',
        text: 'A Wear OS tile with your 5-hour and weekly limits as two rings and Narsil in the middle, a complication for any watch face, and the list of your open conversations. No server and no Claude token.',
        cta: 'How the watch app is built',
      },
      note: 'Both are experimental. Narsil for Android relies on the structure of the claude.ai page, not on a public API, so a Claude update can break it. Narsil Watch only shows what the mod publishes when a turn ends while you are away, and refreshes every 15 minutes. Both install from their source code and only talk to claude.ai (the Android app), ntfy.sh, and GitHub, for Narsil’s drawings.',
    },
    anduril: {
      title: 'Looking for the Narsil desk bot?',
      text: 'The desk bot is now part of Anduril, a separate mod by the same author. Its guides live at anduril.davshn.tech.',
      cta: 'Read the desk bot guides',
    },
  },
  mods: {
    title: 'Mod fundamentals',
    description:
      'The ideas you need before building a Claude Code mod with Claude: what a mod is made of, the $ object, how to install and test a mod, where it runs, and what the MIT license of Narsil Mastermind asks when you reuse its code.',
    intro: [
      'Before you ask Claude to build a mod, it helps to know the pieces every mod shares: three small files, one function that registers hooks (functions that run when something happens in Claude Code), and the $ object that reaches everything outside the mod. With these ideas you can write clear prompts and check what Claude gives you.',
      'Read these guides in order. Each one explains an idea, gives you a prompt to try it with Claude, walks through the code Claude should produce, and ends with a way to check that it works.',
    ],
    listTitle: 'The guides',
    startCta: 'Start the first guide',
    stages: enDiagrams.stages.mods,
  },
  mastermind: {
    title: 'Narsil Mastermind',
    description:
      'Build a voice assistant for Claude Code with Claude, part by part: what each one does, how it works, the prompt to ask Claude for it, and the code to read and compare with what Claude wrote.',
    intro: [
      'Narsil Mastermind has three parts: a mod that runs in every Claude Code session, a hub on your own computer that the mods report to, and a window that shows it all and listens to your voice. Each guide explains one feature: what it does for you, the idea behind it, and the prompt that gets Claude to build it.',
      'Where the original request was recorded, the guide quotes it word for word, so you can see how the author talked to Claude. The code that follows is a reference: read it to understand the result and to check what Claude wrote for you.',
    ],
    listTitle: 'The guides',
    startCta: 'Start the first guide',
    stages: enDiagrams.stages.mastermind,
  },
  android: {
    title: 'Narsil for Android',
    description:
      'How the experimental app that brings claude.ai and Narsil’s alerts together on Android is built: the WebView host, the conversation band, the side menu, the colors, the alerts service, and the encryption.',
    intro: [
      'Narsil for Android is an open source app that hosts the real claude.ai web app in a WebView, dresses it in Narsil’s colors, adds her band and side menu block, and turns the alerts of the Narsil mod into native notifications. Each guide explains one of its parts: what it does, how it works, and how to ask Claude to build it.',
      'It is experimental: it relies on the structure of the claude.ai page, not on a public API, so a Claude update can break it. Its code is public under the MIT license, so the guides quote it and link to each file.',
    ],
    listTitle: 'The guides',
    startCta: 'Start the first guide',
    stages: enDiagrams.stages.android,
  },
  watch: {
    title: 'Narsil Watch',
    description:
      'How the experimental Wear OS app that puts your Claude limits and open conversations on your wrist is built: the state from ntfy, the tile, the complication, and the app.',
    intro: [
      'Narsil Watch is an open source Wear OS app that reads the state the Narsil mod publishes on your private ntfy.sh topic and shows it in three places: a tile with two rings for your limits, a complication for any watch face, and an app with every open conversation. Each guide explains one of its parts and how to ask Claude to build it.',
      'It is experimental: it only knows what the mod publishes when a turn ends while you are away from the computer, and it refreshes every 15 minutes. Its code is public under the GPL v3, so the guides quote it and link to each file.',
    ],
    listTitle: 'The guides',
    startCta: 'Start the first guide',
    stages: enDiagrams.stages.watch,
  },
  guide: {
    breadcrumbLabel: 'Breadcrumb',
    stepOf: 'Guide {current} of {total}',
    updated: 'Updated',
    verifiedWith: 'Checked against Claude Code {version}',
    sourcesTitle: 'Going further: how the real mod does it',
    sourcesIntro:
      'These files are part of the original projects. Read them to see how the real project solves the same problem. Code quoted on this page comes from them and keeps its license: {license}.',
    pathNavLabel: 'Guides in this path',
    tocTitle: 'On this page',
    pagerLabel: 'Previous and next guide',
    previous: 'Previous',
    next: 'Next',
    backToPath: 'All guides in this path',
    summaryTitle: 'In this path',
    guideCount: '{count} guides',
    readingMinutes: 'About {value} min of reading',
    readingHours: 'About {value} h of reading',
    guideMinutes: '{value} min',
    stagesTitle: 'The path at a glance',
    stageGuide: 'Guide {number}: {title}',
    coffeeTitle: 'Did this guide help?',
    coffeeText: 'Every guide is free. If this one saved you time, you can buy me a coffee.',
    coffeeCta: 'Buy me a coffee',
  },
  tools: {
    title: 'Tools',
    description:
      'Small in-browser tools that help you understand the guides: try the rules of Narsil Mastermind with your own values before you ask Claude to build them.',
    intro:
      'Each tool runs one rule from Narsil Mastermind so you can try it with your own values. Once you understand the rule, you can describe it clearly to Claude and check that what it builds behaves the same way.',
    privacy:
      'Everything runs in your browser. Nothing you type leaves this page or goes into a link.',
    open: 'Open the tool',
    xp: {
      title: 'XP calculator',
      description:
        'Count finished turns, passing test runs and finished subagents to see the XP, level and stage Narsil reaches in Narsil Mastermind, and how far the next stage is.',
      intro:
        'Narsil earns 10 XP for each finished turn, 5 for each test run that passes and 3 for each subagent that finishes. Each level needs 100 XP more than the one before, and five stages change her look.',
      guideText: 'How Narsil earns experience and grows',
      turnsLabel: 'Finished turns',
      testsLabel: 'Passing test runs',
      agentsLabel: 'Finished subagents',
      resultLabel: 'Where Narsil stands',
      total: '{xp} XP in total.',
      level: 'Level {level} · {into}/{needed} XP',
      stage: 'Stage {stage} of {stages}.',
      nextStage:
        'Stage {stage} starts at level {level}: {xp} XP more, about {turns} more finished turns.',
      grown: 'Narsil is fully grown: stage 5 is the last one.',
    },
    cache: {
      title: 'Cache clock',
      description:
        'Choose a subscription or an API key and the minutes since the last request to see how much prompt cache is left, as Narsil Mastermind counts it.',
      intro:
        'The prompt cache lasts 60 minutes on a subscription plan and 5 minutes with an API key, counted from the last request of the last turn. Once it goes cold, the next message is charged in full. You can also set another length by hand to try it.',
      guideText: 'How Narsil Mastermind shows the prompt cache',
      accountLabel: 'How you use Claude Code',
      accounts: {
        plan: 'Subscription plan',
        api: 'API key',
        custom: 'Set by hand',
      },
      customLabel: 'Cache length (minutes)',
      elapsedLabel: 'Minutes since the last request',
      resultLabel: 'Prompt cache',
      lasts: 'The cache lasts {minutes} min.',
      warm: 'Cache: {left} min left',
      cold: 'Cold cache: the next message is charged in full',
    },
  },
  support: {
    title: 'Support Narsil Workshop',
    description:
      'Narsil Workshop is free and will never have ads or a price. If it helps you, you can buy me a coffee to help write more guides.',
    lines: [
      'Thank you for reading Narsil Workshop. Every guide here is free, and it will stay that way: no ads, no sign-up, and no cost, ever.',
      'If a guide helped you build your own mod with Claude, you can buy me a coffee. It is a one-time payment of whatever amount you like, and it is completely optional.',
      'Each coffee goes into writing more guides, prompts, and tools for people who want to build with Claude Code and understand what they build.',
    ],
    donate: 'Buy me a coffee',
    unavailable: 'Donations are not open yet.',
    flow: {
      title: 'Where your coffee goes',
      steps: ['One coffee', 'Time to write and maintain guides', 'Free guides for everyone'],
      promises: ['No ads', 'No sign-up', 'No analytics, never asks for your tokens'],
    },
    about: {
      title: 'About the developer',
      name: 'Hernán David Figueroa',
      photoAlt: 'Photo of Hernán David Figueroa',
      bio: 'Full-stack developer with more than 8 years of experience, specialized in secure payments. I work on POS terminals and payment features for Android and iOS in the fintech sector. I built Narsil Mastermind and this workshop so anyone can understand and extend Claude Code. I live in Bogotá.',
      connect: 'Let’s connect:',
    },
    reposTitle: 'The source code',
    repos: {
      mastermind: 'Narsil Mastermind, the voice assistant for Claude Code',
      android: 'Narsil for Android, the phone app',
      watch: 'Narsil Watch, the Wear OS app',
    },
    developer: {
      text: 'I build and maintain Narsil Mastermind and this workshop on my own.',
      link: 'See my developer profile',
    },
  },
}

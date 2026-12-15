export const locales = ['en', 'es', 'it', 'fr', 'pt'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const ogLocales: Record<Locale, string> = {
  en: 'en_US',
  es: 'es_ES',
  it: 'it_IT',
  fr: 'fr_FR',
  pt: 'pt_BR',
}

export const languageTags: Record<Locale, string> = {
  en: 'en',
  es: 'es',
  it: 'it',
  fr: 'fr',
  pt: 'pt-BR',
}

export const localeNames: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  it: 'Italiano',
  fr: 'Français',
  pt: 'Português (Brasil)',
}

export function isLocale(value: string): value is Locale {
  return locales.some((l) => l === value)
}

export interface RouteCopy {
  title: string
  description: string
}

export interface StateCopy {
  label: string
  text: string
}

export interface ShowcaseCopy {
  title: string
  text: string
  alt: string
  detailAlt?: string
}

export interface StageCopy {
  title: string
  text: string
}

export interface AppCopy {
  title: string
  text: string
  cta: string
}

export interface PathCopy {
  title: string
  description: string
  intro: [string, string]
  listTitle: string
  startCta: string
  stages: StageCopy[]
}

export const pathKeys = ['mods', 'mastermind', 'android', 'watch'] as const
export type PathKey = (typeof pathKeys)[number]

export interface DiagramCopy {
  stages: Record<PathKey, StageCopy[]>
}

export interface TranslationShape {
  meta: {
    siteName: string
    title: string
    description: string
  }
  common: {
    skipToContent: string
    toggleTheme: string
    language: string
    mainNavigation: string
  }
  nav: {
    mods: string
    routes: string
    tools: string
    support: string
  }
  footer: {
    description: string
    donate: string
    support: string
    trademark: string
    license: string
    privacy: string
  }
  home: {
    headline: string
    subheadline: string
    cta: string
    fundamentalsCta: string
    heroAlt: string
    states: {
      title: string
      subtitle: string
      items: [StateCopy, StateCopy, StateCopy, StateCopy]
    }
    showcase: {
      title: string
      subtitle: string
      items: [ShowcaseCopy, ShowcaseCopy, ShowcaseCopy]
      note: string
    }
    aboutTitle: string
    about: [string, string]
    repoCta: string
    routesTitle: string
    routes: [RouteCopy, RouteCopy, RouteCopy]
    guide: {
      hello: string
      statusDetail: string
      startText: string
      routes: string
      showcase: string
    }
    apps: {
      badge: string
      title: string
      text: string
      android: AppCopy
      watch: AppCopy
      note: string
    }
    anduril: {
      title: string
      text: string
      cta: string
    }
  }
  mods: PathCopy
  mastermind: PathCopy
  android: PathCopy
  watch: PathCopy
  guide: {
    breadcrumbLabel: string
    stepOf: string
    updated: string
    verifiedWith: string
    sourcesTitle: string
    sourcesIntro: string
    pathNavLabel: string
    tocTitle: string
    pagerLabel: string
    previous: string
    next: string
    backToPath: string
    summaryTitle: string
    guideCount: string
    readingMinutes: string
    readingHours: string
    guideMinutes: string
    stagesTitle: string
    stageGuide: string
    coffeeTitle: string
    coffeeText: string
    coffeeCta: string
  }
  tools: {
    title: string
    description: string
    intro: string
    privacy: string
    open: string
    xp: {
      title: string
      description: string
      intro: string
      guideText: string
      turnsLabel: string
      testsLabel: string
      agentsLabel: string
      resultLabel: string
      total: string
      level: string
      stage: string
      nextStage: string
      grown: string
    }
    cache: {
      title: string
      description: string
      intro: string
      guideText: string
      accountLabel: string
      accounts: { plan: string; api: string; custom: string }
      customLabel: string
      elapsedLabel: string
      resultLabel: string
      lasts: string
      warm: string
      cold: string
    }
  }
  support: {
    title: string
    description: string
    lines: [string, string, string]
    donate: string
    unavailable: string
    flow: {
      title: string
      steps: [string, string, string]
      promises: [string, string, string]
    }
    about: {
      title: string
      name: string
      photoAlt: string
      bio: string
      connect: string
    }
    reposTitle: string
    repos: {
      mastermind: string
      android: string
      watch: string
    }
    developer: {
      text: string
      link: string
    }
  }
}

import { expect, test } from '@playwright/test'

import { locales } from '../src/i18n/index'
import { useTranslations } from '../src/i18n/utils'

const FIRST_GUIDE = 'what-is-a-mod'
const PRIVATE_REPOSITORIES =
  /github\.com\/davshn\/(?:narsil-landing|narsil-claude|narsil-pwa|landingTemplate)/iv

test.describe('Mod fundamentals', () => {
  for (const locale of locales) {
    const t = useTranslations(locale)

    test(`/${locale}/mods/ lists five guides in order and starts with the first one`, async ({
      page,
    }) => {
      await page.goto(`/${locale}/mods/`)
      await expect(page.getByRole('heading', { level: 1, name: t.mods.title })).toBeVisible()
      await expect(page.locator('[data-guide-list] > li')).toHaveCount(5)
      await page.getByRole('link', { name: t.mods.startCta }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/mods/${FIRST_GUIDE}/$`, 'v'))
    })

    test(`/${locale}/mods/${FIRST_GUIDE}/ renders the guide template`, async ({ page }) => {
      await page.goto(`/${locale}/mods/${FIRST_GUIDE}/`)
      await expect(page.locator('html')).toHaveAttribute('lang', /^[a-z]{2}(?:-[A-Z]{2})?$/v)
      await expect(page.locator('[data-guide-meta]')).toContainText('2.1.332')
      await expect(page.locator('[data-guide-body] h2')).toHaveCount(6)
      await expect(page.locator('[data-guide-body] pre.astro-code').first()).toBeVisible()
      await expect(page.locator('[data-guide-sources] a').first()).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/davshn\/narsil-mastermind\/blob\/main\//v,
      )
      await expect(page.locator('[data-direction="previous"]')).toHaveCount(0)
      await expect(page.locator('[data-direction="next"]')).toHaveCount(1)
      await expect(page.locator('main [data-donate]')).toHaveText(t.guide.coffeeCta)
    })
  }

  test('previous and next walk the whole path and stop at both ends', async ({ page }) => {
    await page.goto(`/en/mods/${FIRST_GUIDE}/`)
    const visited = [new URL(page.url()).pathname]
    for (let step = 0; step < 4; step += 1) {
      await page.locator('[data-direction="next"] a').click()
      visited.push(new URL(page.url()).pathname)
    }
    expect(new Set(visited).size).toBe(5)
    await expect(page.locator('[data-direction="next"]')).toHaveCount(0)
    await page.locator('[data-direction="previous"] a').click()
    expect(new URL(page.url()).pathname).toBe(visited[3])
  })

  test('the header marks the fundamentals link as current on a guide', async ({ page }) => {
    await page.goto(`/en/mods/${FIRST_GUIDE}/`)
    const link = page.locator('.header-nav a', { hasText: useTranslations('en').nav.mods })
    await expect(link).toHaveAttribute('data-active', 'true')
  })

  for (const path of [
    '/en/',
    '/en/support/',
    '/en/mods/',
    `/en/mods/${FIRST_GUIDE}/`,
    '/en/mods/mastermind/',
    '/en/mods/mastermind/what-it-is/',
  ]) {
    test(`${path} links to no private repository`, async ({ page }) => {
      await page.goto(path)
      const hrefs = await page
        .locator('a[href]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
      expect(hrefs.filter((href) => PRIVATE_REPOSITORIES.test(href))).toEqual([])
    })
  }
})

const MASTERMIND_GUIDES = [
  'what-it-is',
  'the-hub',
  'session-reports',
  'the-window',
  'mind-map',
  'chat-and-prompts',
  'permissions-and-questions',
  'the-ear',
  'dictation',
  'reading-aloud',
  'approving-by-voice',
  'projects',
  'orchestrator',
  'plan-and-warnings',
  'vulnerabilities',
  'narsil-levels-and-mood',
  'keys-and-privacy',
]

test.describe('Narsil Mastermind path', () => {
  for (const locale of locales) {
    const t = useTranslations(locale)

    test(`/${locale}/mods/mastermind/ lists the Mastermind guides in order`, async ({ page }) => {
      await page.goto(`/${locale}/mods/mastermind/`)
      await expect(page.getByRole('heading', { level: 1, name: t.mastermind.title })).toBeVisible()
      const hrefs = await page
        .locator('[data-guide-list] a')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
      expect(hrefs).toEqual(MASTERMIND_GUIDES.map((slug) => `/${locale}/mods/mastermind/${slug}/`))
    })

    test(`/${locale}/ links the first learning path to the Mastermind path`, async ({ page }) => {
      await page.goto(`/${locale}/`)
      await page.locator('#routes .path-card-link').first().click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/mods/mastermind/$`, 'v'))
    })
  }

  for (const slug of MASTERMIND_GUIDES) {
    test(`/en/mods/mastermind/${slug}/ follows the path template`, async ({ page }) => {
      await page.goto(`/en/mods/mastermind/${slug}/`)
      await expect(page.locator('[data-guide-body] > h2')).toHaveText([
        'What it does',
        'How it works inside',
        'Build it with Claude',
        'Reference code',
        'Common mistakes and how to test it',
        'Going further',
      ])
      await expect(page.locator('.guide-breadcrumb a').nth(1)).toHaveAttribute(
        'href',
        '/en/mods/mastermind/',
      )
      await expect(page.locator('[data-guide-sources] a').first()).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/davshn\/narsil-mastermind\/blob\/main\//v,
      )
    })
  }
})

test.describe('Guide workshop layout', () => {
  const GUIDE = '/en/mods/mastermind/the-hub/'
  const t = useTranslations('en')

  test('shows the path and the table of contents beside the text on a wide screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(GUIDE)
    const path = page.getByRole('navigation', { name: t.guide.pathNavLabel })
    await expect(path).toBeVisible()
    await expect(path.locator('[aria-current="page"]')).toHaveAttribute('href', GUIDE)
    await expect(path.locator('.guide-path-link')).toHaveCount(MASTERMIND_GUIDES.length)
    const toc = page.getByRole('navigation', { name: t.guide.tocTitle })
    await expect(toc).toBeVisible()
    await expect(toc.locator('a').first()).toHaveAttribute('href', '#what-it-does')
    await expect(page.locator('.guide-disclosures')).toBeHidden()
  })

  test('marks the section the reader scrolled to', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(GUIDE)
    await page.evaluate(() => {
      document.querySelectorAll('[data-guide-body] > h2')[3]?.scrollIntoView({ block: 'start' })
    })
    const toc = page.getByRole('navigation', { name: t.guide.tocTitle })
    await expect(toc.locator('[aria-current="location"]')).toHaveText('Reference code')
  })

  test('folds the path and the table of contents above the text on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto(GUIDE)
    await expect(page.getByRole('navigation', { name: t.guide.pathNavLabel })).toBeHidden()
    const path = page.locator('.guide-disclosure-path')
    await expect(path).toBeVisible()
    await path.locator('summary').click()
    await expect(path.locator('[aria-current="page"]')).toBeVisible()
    await page.locator('.guide-disclosure-toc summary').click()
    await page.locator('.guide-disclosure-toc a', { hasText: 'Going further' }).click()
    await expect(page).toHaveURL(/#going-further$/v)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
})

const EXPERIMENTAL_PATHS = [
  {
    route: 'android',
    repo: 'narsil-android',
    guides: [
      'what-it-is',
      'webview-host',
      'conversation-band',
      'sidebar',
      'colors-and-mode',
      'alerts-service',
      'encryption-and-settings',
    ],
  },
  {
    route: 'watch',
    repo: 'narsil-watch',
    guides: ['what-it-is', 'reading-the-state', 'tile', 'complication', 'app-and-refresh'],
  },
] as const

for (const { route, repo, guides } of EXPERIMENTAL_PATHS) {
  test.describe(`Experimental ${route} path`, () => {
    for (const locale of locales) {
      const t = useTranslations(locale)

      test(`/${locale}/${route}/ lists its guides in order`, async ({ page }) => {
        await page.goto(`/${locale}/${route}/`)
        await expect(page.getByRole('heading', { level: 1, name: t[route].title })).toBeVisible()
        const hrefs = await page
          .locator('[data-guide-list] a')
          .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
        expect(hrefs).toEqual(guides.map((slug) => `/${locale}/${route}/${slug}/`))
      })

      test(`/${locale}/ links the ${route} app card to its path`, async ({ page }) => {
        await page.goto(`/${locale}/`)
        const link = page.locator(`[data-app="${route}"] [data-app-guides]`)
        await expect(link).toHaveText(t.home.apps[route].cta)
        await link.click()
        await expect(page).toHaveURL(new RegExp(`/${locale}/${route}/$`, 'v'))
      })
    }

    for (const slug of guides) {
      test(`/en/${route}/${slug}/ follows the path template and quotes its public repository`, async ({
        page,
      }) => {
        await page.goto(`/en/${route}/${slug}/`)
        await expect(page.locator('[data-guide-body] > h2')).toHaveText([
          'What it does',
          'How it works inside',
          'Build it with Claude',
          'Reference code',
          'Common mistakes and how to test it',
          'Going further',
        ])
        await expect(page.locator('.guide-breadcrumb a').nth(1)).toHaveAttribute(
          'href',
          `/en/${route}/`,
        )
        const hrefs = await page
          .locator('a')
          .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
        expect(hrefs.filter((href) => PRIVATE_REPOSITORIES.test(href))).toEqual([])
        await expect(page.locator('[data-guide-body]')).toContainText(/experimental/iv)
        await expect(page.locator('[data-guide-sources] a').first()).toHaveAttribute(
          'href',
          /^https:\/\/github\.com\/davshn\/narsil-(?:android|watch|pet)\/blob\/main\//v,
        )
        await expect(page.locator('[data-guide-sources]')).toContainText(repo)
      })
    }
  })
}

test.describe('Path curriculum', () => {
  const t = useTranslations('en')

  test('summarizes the path and lists its guides as a numbered curriculum', async ({ page }) => {
    await page.goto('/en/mods/mastermind/')
    const summary = page.locator('[data-path-summary]')
    await expect(summary).toContainText(`${MASTERMIND_GUIDES.length} guides`)
    await expect(summary).toContainText(/About \d+ (?:h|min) of reading/v)
    await expect(page.locator('.curriculum-number')).toHaveCount(MASTERMIND_GUIDES.length)
    await expect(page.locator('.curriculum-meta').first()).toHaveText(/^\d+ min$/v)
    await expect(page.getByRole('link', { name: t.mastermind.startCta })).toHaveAttribute(
      'href',
      `/en/mods/mastermind/${MASTERMIND_GUIDES[0]}/`,
    )
  })

  for (const width of [320, 1440]) {
    test(`fits the curriculum in ${width} px without scrolling sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/en/mods/mastermind/')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
    })
  }
})

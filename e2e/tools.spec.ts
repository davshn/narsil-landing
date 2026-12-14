import { expect, test } from '@playwright/test'

import { locales } from '../src/i18n/index'
import { useTranslations } from '../src/i18n/utils'

test.describe('Interactive tools', () => {
  for (const locale of locales) {
    const t = useTranslations(locale)

    test(`/${locale}/tools/ is in the header and lists every tool`, async ({ page }) => {
      await page.goto(`/${locale}/`)
      const navLink = page.locator(`header a[href="/${locale}/tools/"]`).first()
      await expect(navLink).toHaveText(t.nav.tools)

      await page.goto(`/${locale}/tools/`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.tools.title)
      const links = page.locator('[data-tool-list] a')
      await expect(links).toHaveText([t.tools.xp.title, t.tools.cache.title])
      const hrefs = await links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('href')),
      )
      expect(hrefs).toEqual(['xp', 'cache'].map((slug) => `/${locale}/tools/${slug}/`))
    })

    test(`/${locale}/tools/cache/ counts the cache down in the browser`, async ({ page }) => {
      const copy = t.tools.cache
      await page.goto(`/${locale}/tools/cache/`)
      const result = page.getByRole('status')
      const elapsed = page.getByLabel(copy.elapsedLabel)
      await expect(async () => {
        await elapsed.fill('10')
        await expect(result).toContainText(copy.cold)
      }).toPass()
      await page.getByLabel(copy.accounts.plan).check()
      await expect(result).not.toContainText(copy.cold)
      await expect(page.locator('[data-tool-guide]')).toHaveAttribute(
        'href',
        `/${locale}/mods/mastermind/narsil-levels-and-mood/`,
      )
    })

    test(`/${locale}/tools/xp/ computes Narsil's level in the browser`, async ({ page }) => {
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      const copy = t.tools.xp
      await page.goto(`/${locale}/tools/xp/`)
      const result = page.getByRole('status')
      const turns = page.getByLabel(copy.turnsLabel)
      await expect(async () => {
        await turns.fill('6000')
        await expect(result).toContainText(copy.grown)
      }).toPass()
      await expect(page).toHaveURL(`/${locale}/tools/xp/`)
      await expect(page.locator('[data-tool-guide]')).toHaveAttribute(
        'href',
        `/${locale}/mods/mastermind/narsil-levels-and-mood/`,
      )
      const origin = new URL(page.url()).origin
      expect(requests.filter((url) => !url.startsWith(origin))).toEqual([])
    })
  }
})

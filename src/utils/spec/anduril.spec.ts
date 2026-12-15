// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { locales } from '@i18n/index'

import { ANDURIL_SITE_URL, andurilBotGuidesUrl } from '../anduril'
import { isHttpsUrl } from '../https-url'

describe('Anduril links', () => {
  it('points to the https Anduril Workshop', () => {
    expect(ANDURIL_SITE_URL).toBe('https://anduril.davshn.tech')
    expect(isHttpsUrl(ANDURIL_SITE_URL)).toBe(true)
  })

  it.each(locales)('opens the desk bot guides in the same language for %s', (locale) => {
    expect(andurilBotGuidesUrl(locale)).toBe(`https://anduril.davshn.tech/${locale}/bot/`)
  })
})

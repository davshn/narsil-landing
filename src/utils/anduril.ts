import type { Locale } from '@i18n/index'

export const ANDURIL_SITE_URL = 'https://anduril.davshn.tech'

export function andurilBotGuidesUrl(locale: Locale): string {
  return `${ANDURIL_SITE_URL}/${locale}/bot/`
}

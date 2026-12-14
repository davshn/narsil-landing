import type { PathKey } from '@i18n/index'

export const PATH_STAGE_STARTS: Record<PathKey, readonly string[]> = {
  mods: ['what-is-a-mod', 'the-dollar-object', 'install-and-test', 'surfaces', 'license'],
  mastermind: [
    'what-it-is',
    'the-window',
    'permissions-and-questions',
    'projects',
    'vulnerabilities',
    'keys-and-privacy',
  ],
  android: ['what-it-is', 'webview-host', 'conversation-band', 'colors-and-mode', 'alerts-service'],
  watch: ['what-it-is', 'reading-the-state', 'tile', 'app-and-refresh'],
}

export function groupStages<T extends { slug: string }>(
  guides: readonly T[],
  starts: readonly string[],
): T[][] {
  const positions = starts.map((start) => guides.findIndex((guide) => guide.slug === start))
  return positions.map((position, index) => {
    if (position === -1) return []
    const later = positions.slice(index + 1).filter((next) => next > position)
    const end = later.length > 0 ? Math.min(...later) : guides.length
    return guides.slice(position, end)
  })
}

export interface NumberedGuide {
  number: number
  title: string
  href: string
}

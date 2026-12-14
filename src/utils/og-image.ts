export const OG_IMAGE_KEYS = ['home', 'mods', 'mastermind', 'tools'] as const

export type OgImageKey = (typeof OG_IMAGE_KEYS)[number]

const SECTIONS: ReadonlyArray<{ prefix: string[]; key: OgImageKey }> = [
  { prefix: ['mods', 'mastermind'], key: 'mastermind' },
  { prefix: ['mods'], key: 'mods' },
  { prefix: ['android'], key: 'home' },
  { prefix: ['watch'], key: 'home' },
  { prefix: ['tools'], key: 'tools' },
]

export function ogImageKeyFor(pathname: string): OgImageKey {
  const [, ...rest] = pathname.split('/').filter((segment) => segment !== '')
  const section = SECTIONS.find(({ prefix }) =>
    prefix.every((segment, index) => rest[index] === segment),
  )
  return section?.key ?? 'home'
}

export function ogImagePath(pathname: string): string {
  return `/og/${ogImageKeyFor(pathname)}.png`
}

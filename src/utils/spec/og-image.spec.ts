import { describe, expect, it } from 'vitest'

import { OG_IMAGE_KEYS, ogImageKeyFor, ogImagePath } from '../og-image'

describe('ogImageKeyFor', () => {
  it('picks the image of the path a page belongs to, in any locale', () => {
    expect(ogImageKeyFor('/en/mods/mastermind/the-hub/')).toBe('mastermind')
    expect(ogImageKeyFor('/pt/mods/mastermind/')).toBe('mastermind')
    expect(ogImageKeyFor('/fr/android/sidebar/')).toBe('home')
    expect(ogImageKeyFor('/pt/watch/tile/')).toBe('home')
    expect(ogImageKeyFor('/it/mods/what-is-a-mod/')).toBe('mods')
    expect(ogImageKeyFor('/fr/mods/')).toBe('mods')
    expect(ogImageKeyFor('/en/tools/xp/')).toBe('tools')
  })

  it('falls back to the general image for the home, support and anything else', () => {
    expect(ogImageKeyFor('/en/')).toBe('home')
    expect(ogImageKeyFor('/es/support/')).toBe('home')
    expect(ogImageKeyFor('/')).toBe('home')
    expect(ogImageKeyFor('/en/mods-extra/')).toBe('home')
  })
})

describe('ogImagePath', () => {
  it('serves each image from /og/ as a PNG', () => {
    expect(OG_IMAGE_KEYS).toEqual(['home', 'mods', 'mastermind', 'tools'])
    expect(ogImagePath('/en/mods/mastermind/')).toBe('/og/mastermind.png')
  })
})

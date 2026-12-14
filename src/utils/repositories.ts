export const REPOSITORIES = {
  mastermind: 'https://github.com/davshn/narsil-mastermind',
  pet: 'https://github.com/davshn/narsil-pet',
  android: 'https://github.com/davshn/narsil-android',
  watch: 'https://github.com/davshn/narsil-watch',
} as const

export type RepositoryKey = keyof typeof REPOSITORIES

export const REPOSITORY_LICENSES: Record<RepositoryKey, string> = {
  mastermind: 'MIT',
  pet: 'GPL v3',
  android: 'MIT',
  watch: 'GPL v3',
}

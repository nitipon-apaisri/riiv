export type Status = {
  state: 'checking' | 'installed' | 'missing' | 'error'
  source?: 'homebrew' | 'appstore' | 'manual' | 'system'
  version?: string
  path?: string
  error?: string
}

import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { timedOut, type Run } from './run'

export const appDirs = (home: string): string[] => [
  '/Applications',
  '/Applications/Utilities',
  join(home, 'Applications'),
  '/System/Applications'
]

export type App = { path: string; version?: string; appStore: boolean }
export type Apps = { byBundleId: Map<string, App>; error?: string }

export async function readApps(run: Run, dirs: string[]): Promise<Apps> {
  const result: Apps = { byBundleId: new Map() }

  /** A missing value is normal. Only a timeout makes the scan incomplete. */
  async function plistValue(app: string, key: string): Promise<string | undefined> {
    try {
      const plist = join(app, 'Contents/Info.plist')
      const value = await run('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', plist])
      return value.trim() || undefined
    } catch (error) {
      if (timedOut(error)) result.error = 'Reading the installed apps took too long'
      return undefined
    }
  }

  async function list(dir: string): Promise<string[]> {
    try {
      const names = await readdir(dir)
      return names.filter((name) => name.endsWith('.app')).map((name) => join(dir, name))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        result.error = `Couldn't read ${dir}`
      }
      return []
    }
  }

  const paths = (await Promise.all(dirs.map(list))).flat()
  const found = await Promise.all(
    paths.map(async (path) => {
      const id = await plistValue(path, 'CFBundleIdentifier')
      if (!id) return
      const version = await plistValue(path, 'CFBundleShortVersionString')
      const appStore = existsSync(join(path, 'Contents/_MASReceipt/receipt'))
      return { id, app: { path, version, appStore } }
    })
  )
  // Two copies of an app: the one in the first folder wins.
  for (const entry of found) {
    if (entry && !result.byBundleId.has(entry.id)) result.byBundleId.set(entry.id, entry.app)
  }
  return result
}

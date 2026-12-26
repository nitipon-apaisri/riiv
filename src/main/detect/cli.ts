import { constants } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { Run } from './run'

const MARK = '__PATH__'

/**
 * On a Mac without the Command Line Tools these are stubs in /usr/bin that open Apple's install
 * popup when run. Nothing in detection may run them.
 */
const STUBS = new Set(['git', 'python3', 'clang', 'make'])

/** Where tools usually go, for when the shell's PATH lacks a folder or can't be read. */
export const toolDirs = (home: string): string[] => [
  '/opt/homebrew/bin',
  '/usr/local/bin',
  '/usr/bin',
  join(home, '.local/bin'),
  join(home, '.cargo/bin')
]

export type ShellPath = { dirs: string[]; error?: string }

/** The folders between the two markers, so anything the shell setup prints is ignored. */
export function parsePath(out: string): string[] | null {
  const dirs = out.split(MARK)[1]?.split(':').filter(isAbsolute)
  return dirs?.length ? dirs : null
}

export async function readShellPath(run: Run, usual: string[]): Promise<ShellPath> {
  // Braces matter: `$PATH__PATH__` would be read as one, empty, variable.
  const out = await run('/bin/zsh', ['-ilc', `printf %s "${MARK}\${PATH}${MARK}"`]).catch(() => '')
  const dirs = parsePath(out)
  return dirs
    ? { dirs: [...new Set([...dirs, ...usual])] }
    : { dirs: usual, error: "Couldn't read the shell's PATH" }
}

export const isStub = (path: string): boolean =>
  path.startsWith('/usr/bin/') && STUBS.has(path.slice('/usr/bin/'.length))

/** Every place `name` can be run from, in PATH order. Looks at the files, never runs them. */
export async function findBinary(name: string, dirs: string[]): Promise<string[]> {
  const found = await Promise.all(
    dirs.map(async (dir) => {
      const path = join(dir, name)
      try {
        await access(path, constants.X_OK)
        return (await stat(path)).isFile() ? path : undefined
      } catch {
        return undefined
      }
    })
  )
  return found.filter((path) => path !== undefined)
}

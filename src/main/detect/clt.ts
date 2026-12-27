import { existsSync } from 'node:fs'
import { timedOut, type Run } from './run'

/** `path` is the active developer folder, absent when the Command Line Tools are missing. */
export type Clt = { path?: string; error?: string }

export async function readClt(run: Run): Promise<Clt> {
  try {
    const path = (await run('/usr/bin/xcode-select', ['-p'])).trim()
    return path && existsSync(path) ? { path } : {}
  } catch (error) {
    // It exits with an error when nothing is installed, so only a timeout is a failed check.
    return timedOut(error) ? { error: 'The Command Line Tools check took too long' } : {}
  }
}

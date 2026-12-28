import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { z } from 'zod'
import type { Run } from './detect/run'

/** The part of a node-pty process that is used here. */
export type Pty = {
  pid: number
  onData(listener: (data: string) => void): void
  onExit(listener: () => void): void
  write(data: string): void
  resize(cols: number, rows: number): void
  kill(): void
  pause(): void
  resume(): void
}
type Size = { cols: number; rows: number }

const side = z.number().int().min(1).max(1000)
const sizeSchema = z.object({ cols: side, rows: side })
/** The largest paste. */
const inputSchema = z.string().max(1_000_000)

const lengthSchema = z.number().int().nonnegative()

/** How much output may wait to be drawn. With more, a program can't be stopped in time. */
const AHEAD = 100_000

/** How long the output has to be quiet before a look at what is running. */
const QUIET = 500

/** The user's own shell. */
export function shellPath(env: NodeJS.ProcessEnv): string {
  return env['SHELL'] && existsSync(env['SHELL']) ? env['SHELL'] : '/bin/zsh'
}

export function shellEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  // An app opened from Finder may have no language, and then accents and Thai break.
  const hasLanguage = env['LC_ALL'] || env['LC_CTYPE'] || env['LANG']
  return {
    ...env,
    ...(!hasLanguage && { LANG: 'en_US.UTF-8' }),
    COLORTERM: 'truecolor',
    // Not that of a terminal this app was started from, which has its own setup files.
    TERM_PROGRAM: 'RIIV'
  }
}

function spawnShell({ cols, rows }: Size): Pty {
  // Loaded here, so a broken module can't stop the app from opening.
  const { spawn } = createRequire(__filename)('node-pty') as typeof import('node-pty')
  return spawn(shellPath(process.env), ['-l'], {
    name: 'xterm-256color',
    cwd: homedir(),
    cols,
    rows,
    env: shellEnv(process.env)
  })
}

/** One shell. Only what the user types or pastes in the terminal may be given to `write`. */
export function createTerminal(
  on: {
    data: (data: string) => void
    exit: () => void
    /** A command may have ended. */
    idle: () => void
  },
  run: Run,
  spawn: (size: Size) => Pty = spawnShell
) {
  let shell: Pty | null = null
  /** Enter was pressed, and no command has ended since. */
  let entered = false
  /** Characters that the page has not drawn yet. */
  let ahead = 0
  let timer: NodeJS.Timeout | undefined

  /**
   * Whether something other than the shell's prompt has the terminal. Not by name: a script that
   * zsh runs is called zsh too.
   */
  async function isBusy(): Promise<boolean> {
    if (!shell) return false
    const { pid } = shell
    try {
      return Number(await run('/bin/ps', ['-o', 'tpgid=', '-p', String(pid)])) !== pid
    } catch {
      // Better to ask once too often than to stop an install.
      return shell?.pid === pid
    }
  }

  /**
   * The prompt after a command is output too, so there is always something to wait for.
   * shortcut: a shell function that is silent for longer than `QUIET` counts as ended, and its real
   * end is missed. Shell integration, as in VS Code, if that turns out to matter.
   */
  function lookWhenQuiet(): void {
    clearTimeout(timer)
    if (!entered) return
    timer = setTimeout(async () => {
      const looked = shell
      if ((await isBusy()) || shell !== looked || !entered) return
      entered = false
      on.idle()
    }, QUIET)
  }

  function end(): void {
    const old = shell
    shell = null
    entered = false
    clearTimeout(timer)
    old?.kill()
  }

  return {
    isBusy,
    isRunning: () => shell !== null,
    end,
    start(size: unknown): void {
      const parsed = sizeSchema.parse(size)
      end()
      const started = spawn(parsed)
      shell = started
      ahead = 0
      started.onData((data) => {
        if (shell !== started) return
        on.data(data)
        ahead += data.length
        if (ahead > AHEAD) started.pause()
        lookWhenQuiet()
      })
      started.onExit(() => {
        if (shell !== started) return
        shell = null
        entered = false
        clearTimeout(timer)
        on.exit()
        on.idle()
      })
    },
    write(data: unknown): void {
      const input = inputSchema.parse(data)
      shell?.write(input)
      if (/[\r\n]/.test(input)) {
        entered = true
        lookWhenQuiet()
      }
    },
    /** The page has drawn this many characters. */
    drawn(length: unknown): void {
      ahead -= lengthSchema.parse(length)
      if (ahead <= AHEAD) shell?.resume()
    },
    resize(size: unknown): void {
      const { cols, rows } = sizeSchema.parse(size)
      shell?.resize(cols, rows)
    }
  }
}

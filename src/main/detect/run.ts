import { execFile } from 'node:child_process'

/** Runs a fixed command and gives back what it printed. Rejects if it fails. */
export type Run = (command: string, args: string[]) => Promise<string>

export const run: Run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = execFile(
      command,
      args,
      {
        timeout: 5000,
        // An interactive shell ignores the default SIGTERM.
        killSignal: 'SIGKILL',
        maxBuffer: 64 * 1024 * 1024,
        env: {
          ...process.env,
          TERM: 'dumb',
          HOMEBREW_NO_AUTO_UPDATE: '1',
          // Homebrew reports each command to its usage statistics, and the user didn't run these.
          HOMEBREW_NO_ANALYTICS: '1'
        }
      },
      (error, stdout) => (error ? reject(error) : resolve(stdout))
    )
    // Nothing here may wait for an answer.
    child.stdin?.end()
  })

export const timedOut = (error: unknown): boolean =>
  error instanceof Error && 'killed' in error && error.killed === true

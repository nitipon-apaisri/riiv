import { existsSync } from 'node:fs'
import { z } from 'zod'
import { timedOut, type Run } from './run'

export const BREW_PATHS = ['/opt/homebrew/bin/brew', '/usr/local/bin/brew']

const infoSchema = z.object({
  formulae: z.array(
    z.object({ name: z.string(), installed: z.array(z.object({ version: z.string() })) })
  ),
  casks: z.array(z.object({ token: z.string(), installed: z.string().nullable() }))
})

export type Homebrew = {
  /** Installed version by short name. */
  formula: Map<string, string | undefined>
  cask: Map<string, string | undefined>
  error?: string
}

export async function readHomebrew(run: Run, brewPaths: string[]): Promise<Homebrew> {
  const result: Homebrew = { formula: new Map(), cask: new Map() }
  const brew = brewPaths.find((path) => existsSync(path))
  if (!brew) return result
  try {
    const info = infoSchema.parse(JSON.parse(await run(brew, ['info', '--json=v2', '--installed'])))
    for (const f of info.formulae) result.formula.set(f.name, f.installed.at(-1)?.version)
    // A cask version can carry a build after a comma: "3.39.13,msmi2kd3cjc,a".
    for (const c of info.casks) result.cask.set(c.token, c.installed?.split(',')[0])
  } catch (error) {
    result.error = timedOut(error)
      ? 'Homebrew took too long to answer'
      : "Couldn't read the list from Homebrew"
  }
  return result
}

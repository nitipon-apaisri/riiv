import { existsSync } from 'node:fs'
import { z } from 'zod'
import type { Item } from '../../shared/catalog.schema'
import { timedOut, type Run } from './run'

export const BREW_PATHS = ['/opt/homebrew/bin/brew', '/usr/local/bin/brew']

// Only the scan needs what has a `catch`, so without it the checks still work.
const about = { desc: z.string().catch(''), homepage: z.string().catch('') }
const infoSchema = z.object({
  formulae: z.array(
    z.object({
      ...about,
      name: z.string(),
      installed: z.array(
        z.object({ version: z.string(), installed_on_request: z.boolean().catch(false) })
      )
    })
  ),
  casks: z.array(
    z.object({
      ...about,
      token: z.string(),
      name: z.array(z.string()).catch([]),
      installed: z.string().nullable(),
      artifacts: z.array(z.record(z.string(), z.unknown())).catch([])
    })
  )
})

export type Package = {
  brew: NonNullable<Item['detect']['brew']>
  name: string
  description: string
  homepage: string
  /** A command the user asked for: not an app, and not something another package needs. */
  isTool: boolean
}

export type Homebrew = {
  /** Installed version by short name. */
  formula: Map<string, string | undefined>
  cask: Map<string, string | undefined>
  packages: Package[]
  error?: string
}

export async function readHomebrew(run: Run, brewPaths: string[]): Promise<Homebrew> {
  const result: Homebrew = { formula: new Map(), cask: new Map(), packages: [] }
  const brew = brewPaths.find((path) => existsSync(path))
  if (!brew) return result
  try {
    const info = infoSchema.parse(JSON.parse(await run(brew, ['info', '--json=v2', '--installed'])))
    for (const f of info.formulae) result.formula.set(f.name, f.installed.at(-1)?.version)
    // A cask version can carry a build after a comma: "3.39.13,msmi2kd3cjc,a".
    for (const c of info.casks) result.cask.set(c.token, c.installed?.split(',')[0])
    result.packages = [
      ...info.formulae.map((f) => ({
        brew: { type: 'formula' as const, token: f.name },
        name: f.name,
        description: f.desc,
        homepage: f.homepage,
        isTool: f.installed.some((version) => version.installed_on_request)
      })),
      ...info.casks.map((c) => {
        const kinds = c.artifacts.flatMap(Object.keys)
        return {
          brew: { type: 'cask' as const, token: c.token },
          name: c.name[0] ?? c.token,
          description: c.desc,
          homepage: c.homepage,
          isTool:
            kinds.includes('binary') &&
            !['app', 'suite', 'pkg', 'installer'].some((kind) => kinds.includes(kind))
        }
      })
    ]
  } catch (error) {
    result.error = timedOut(error)
      ? 'Homebrew took too long to answer'
      : "Couldn't read the list from Homebrew"
  }
  return result
}

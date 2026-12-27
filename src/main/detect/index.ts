import { existsSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { Item } from '../../shared/catalog.schema'
import type { Status } from '../../shared/types'
import { appDirs, readApps, type Apps } from './apps'
import { findBinary, isStub, readShellPath, toolDirs, type ShellPath } from './cli'
import { readClt, type Clt } from './clt'
import { BREW_PATHS, readHomebrew, type Homebrew } from './homebrew'
import { run, type Run } from './run'

type Facts = { homebrew: Homebrew; clt: Clt; apps: Apps; shell: ShellPath; home: string }

/** Replaced in tests. */
type Options = {
  run: Run
  home: string
  appDirs: string[]
  toolDirs: string[]
  brewPaths: string[]
}

/** Checks every item. Reads the Mac once, then matches each item against that. */
export async function detectAll(
  items: Item[],
  options: Partial<Options> = {}
): Promise<Record<string, Status>> {
  const runner = options.run ?? run
  const home = options.home ?? homedir()
  const [homebrew, clt, apps, shell] = await Promise.all([
    readHomebrew(runner, options.brewPaths ?? BREW_PATHS),
    readClt(runner),
    readApps(runner, options.appDirs ?? appDirs(home)),
    readShellPath(runner, options.toolDirs ?? toolDirs(home))
  ])
  const facts = { homebrew, clt, apps, shell, home }
  return Object.fromEntries(
    await Promise.all(items.map(async (item) => [item.id, await match(item, facts)] as const))
  )
}

async function match({ id, detect }: Item, facts: Facts): Promise<Status> {
  const { homebrew, clt, apps, shell, home } = facts
  const errors: (string | undefined)[] = []

  const packages = detect.brew && homebrew[detect.brew.type]
  const inBrew = !!detect.brew && !!packages?.has(detect.brew.token)
  if (detect.brew) errors.push(homebrew.error)

  const app = detect.bundleIds?.map((b) => apps.byBundleId.get(b)).find(Boolean)
  if (detect.bundleIds) errors.push(apps.error)

  let binary: string | undefined
  for (const name of detect.binaries ?? []) {
    const found = await findBinary(name, shell.dirs)
    if (!clt.path && found.some(isStub)) errors.push(clt.error)
    binary ??= found.find((path) => clt.path || !isStub(path))
  }
  if (detect.binaries) errors.push(shell.error)

  let file = detect.paths?.map((path) => path.replace(/^~(?=\/)/, home)).find((p) => existsSync(p))
  if (id === 'clt') {
    file = clt.path ?? file
    errors.push(clt.error)
  }

  const path = app?.path ?? binary ?? file
  if (!inBrew && !path) {
    const error = errors.find(Boolean)
    return error ? { state: 'error', error } : { state: 'missing' }
  }

  // A tool in Homebrew's folder counts as Homebrew's even when its list leaves the tool out.
  const cellar = binary && /\/(?:Cellar|Caskroom)\/[^/]+\/([^/]+)\//.exec(await realpath(binary))
  return {
    state: 'installed',
    source: source(),
    version:
      app?.version ??
      (detect.brew && packages?.get(detect.brew.token)) ??
      (cellar ? cellar[1]?.split(',')[0] : undefined),
    path
  }

  function source(): Status['source'] {
    if (id === 'homebrew') return undefined
    if (inBrew || (!app && cellar)) return 'homebrew'
    if (app?.appStore) return 'appstore'
    const inside = (dir: string) => path === dir || path?.startsWith(`${dir}/`)
    if (inside('/System') || inside('/usr/bin') || (clt.path && inside(clt.path))) return 'system'
    return 'manual'
  }
}

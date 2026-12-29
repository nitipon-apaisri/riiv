import { existsSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { Found, Scan } from '../../shared/api'
import type { Item } from '../../shared/catalog.schema'
import { mergeList, sameItem, type Edits } from '../../shared/list'
import { webAddress } from '../links'
import { appDirs, identifyApp, readApps } from './apps'
import { BREW_PATHS, readHomebrew, type Package } from './homebrew'
import { run, type Run } from './run'

const OWN_ID = 'io.github.nitipon-apaisri.riiv'

/** Replaced in tests. */
type Options = { run: Run; home: string; appDirs: string[]; brewPaths: string[] }

/** What the user installed on this Mac that isn't on the list yet. */
export async function scanMac(
  builtIn: Item[],
  edits: Edits,
  options: Partial<Options> = {}
): Promise<Scan> {
  const runner = options.run ?? run
  const home = options.home ?? homedir()
  const brewPaths = options.brewPaths ?? BREW_PATHS
  // The rest of /System comes with every Mac.
  const dirs = options.appDirs ?? appDirs(home).filter((dir) => !dir.startsWith('/System/'))
  const [apps, homebrew] = await Promise.all([
    readApps(runner, dirs),
    readHomebrew(runner, brewPaths)
  ])

  const about = (from?: Package) => ({
    description: from?.description.trim().slice(0, 200) ?? '',
    link: webAddress(from?.homepage ?? '') ?? ''
  })
  const found: Omit<Found, 'category'>[] = []
  const identified = await Promise.all(
    [...apps.byBundleId].map(async ([id, { path }]) => {
      // Safari is in /Applications too, as a link into /System.
      if (id === OWN_ID || (await realpath(path)).startsWith('/System/')) return null
      return identifyApp(runner, path, { home, appDirs: dirs, brewPaths })
    })
  )
  for (const app of identified) {
    if (!app) continue
    const { brew } = app.detect
    const cask = homebrew.packages.find(
      (p) => p.brew.type === 'cask' && p.brew.token === brew?.token
    )
    found.push({ kind: 'app', name: app.name, detect: app.detect, ...about(cask) })
  }
  for (const tool of homebrew.packages.filter((p) => p.isTool)) {
    const { token } = tool.brew
    // With its command, it is still found when it's installed another way later.
    const isCommand = brewPaths.some((brew) => existsSync(join(dirname(brew), token)))
    found.push({
      kind: 'tool',
      name: tool.name,
      detect: { brew: tool.brew, ...(isCommand && { binaries: [token] }) },
      ...about(tool)
    })
  }

  const list = mergeList(builtIn, edits)
  const categoryOf = (id: string) => list.categories.find((c) => c.id === id)?.id ?? null
  // Each item once: an app and a tool can be the same built-in item.
  const taken = list.items.map((item) => item.detect)
  const fresh: Found[] = []
  for (const one of found) {
    if (taken.some((detect) => sameItem(detect, one.detect))) continue
    taken.push(one.detect)
    const known = builtIn.find((item) => sameItem(item.detect, one.detect))
    if (known) {
      taken.push(known.detect)
      const { name, category } = { ...known, ...edits.changed[known.id] }
      // Left empty, it gets its own text and link back, see edits.ts.
      fresh.push({ ...one, name, description: '', link: '', category: categoryOf(category) })
    } else {
      const category = one.kind === 'tool' ? categoryOf('cli') : null
      fresh.push({ ...one, name: one.name.slice(0, 100), category })
    }
  }
  return {
    found: fresh.sort((a, b) => a.name.localeCompare(b.name)),
    errors: [apps.error, homebrew.error].filter((error) => error !== undefined)
  }
}

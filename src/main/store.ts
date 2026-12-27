import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync
} from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { editsSchema } from '../shared/list'
import { DEFAULT_BLUR, lookSchema } from '../shared/look'

const { theme, light, dark, icon, opacity, blur, zoom, sort, layout, badges, marks, collapsed } =
  lookSchema.shape
export const savedShape = {
  links: z.record(z.string(), z.string()).default({}),
  list: editsSchema.prefault({}),
  theme: theme.catch('system'),
  light: light.catch('cream'),
  dark: dark.catch('graphite'),
  icon: icon.catch('cream'),
  opacity: opacity.catch(100),
  blur: blur.catch(DEFAULT_BLUR),
  zoom: zoom.catch(100),
  sort: sort.catch('mine'),
  layout: layout.catch('list'),
  badges: badges.catch(true),
  marks: marks.catch(true),
  collapsed: collapsed.catch([]),
  /** Items that were not in the last export. Stays on this Mac. */
  leftOut: z.array(z.string()).catch([])
}
export type Saved = z.infer<z.ZodObject<typeof savedShape>>
/** What an export holds: everything but what stays on this Mac. */
export type Exported = Omit<Saved, 'leftOut'>

// Loose: settings written by a newer version stay in the file.
const savedSchema = z.looseObject(savedShape)

/** Up to 0.1.0 the app was called Mac In Time. Its folder is beside this one, and stays as it is. */
export function bringOldSettings(dir: string): void {
  const file = join(dir, 'settings.json')
  const old = join(dirname(dir), 'mac-in-time', 'settings.json')
  if (existsSync(file) || !existsSync(old)) return
  try {
    mkdirSync(dir, { recursive: true })
    copyFileSync(old, `${file}.tmp`)
    renameSync(`${file}.tmp`, file)
  } catch (error) {
    // The app still opens, with a new list.
    console.error("Couldn't copy the old settings", error)
  }
}

/** The user's settings, in one small file that is read once and written on every change. */
export function openStore(dir: string) {
  const file = join(dir, 'settings.json')
  let saved = load(file)
  function set(change: Partial<Saved>): void {
    const next = { ...saved, ...change }
    mkdirSync(dir, { recursive: true })
    // Written beside it, then swapped in, so a crash can't leave half a file.
    writeFileSync(`${file}.tmp`, JSON.stringify(next, null, 2))
    renameSync(`${file}.tmp`, file)
    saved = next
  }
  return {
    get: (): Saved => saved,
    /** Nothing was ever saved, or the file was damaged and set aside. */
    isNew: (): boolean => !existsSync(file),
    set,
    /** For an import: keeps the old file beside the new one. */
    replace(next: Exported): void {
      if (existsSync(file)) {
        copyFileSync(file, file.replace(/\.json$/, `.before-import-${Date.now()}.json`))
      }
      set(next)
    }
  }
}

function load(file: string): Saved {
  let text: string
  try {
    text = readFileSync(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error(error)
    return savedSchema.parse({})
  }
  try {
    return savedSchema.parse(JSON.parse(text))
  } catch (error) {
    console.error('Damaged settings file, set aside', error)
    renameSync(file, file.replace('.json', `.damaged-${Date.now()}.json`))
    return savedSchema.parse({})
  }
}

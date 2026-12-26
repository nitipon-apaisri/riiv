import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { editsSchema } from '../shared/list'

// Loose: settings written by a newer version stay in the file.
const savedSchema = z.looseObject({
  links: z.record(z.string(), z.string()).default({}),
  list: editsSchema.prefault({}),
  theme: z.enum(['system', 'light', 'dark']).catch('system')
})
type Saved = z.infer<typeof savedSchema>

/** The user's settings, in one small file that is read once and written on every change. */
export function openStore(dir: string) {
  const file = join(dir, 'settings.json')
  let saved = load(file)
  return {
    get: (): Saved => saved,
    set(change: Partial<Pick<Saved, 'links' | 'list' | 'theme'>>): void {
      const next = { ...saved, ...change }
      mkdirSync(dir, { recursive: true })
      // Written beside it, then swapped in, so a crash can't leave half a file.
      writeFileSync(`${file}.tmp`, JSON.stringify(next, null, 2))
      renameSync(`${file}.tmp`, file)
      saved = next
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

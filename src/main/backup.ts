import { z } from 'zod'
import type { Problem } from '../shared/api'
import type { Item } from '../shared/catalog.schema'
import { mergeList } from '../shared/list'
import { lookOf } from '../shared/look'
import { deleteItem } from './edits'
import { webAddress } from './links'
import { savedShape, type Exported } from './store'

const MARK = { app: 'mac-in-time', version: 1 } as const
/** Far above any real list. */
export const MAX_SIZE = 1_000_000

const DAMAGED = "This isn't a list exported from Mac In Time, or it's damaged."
const NEWER = 'This list comes from a newer version of Mac In Time. Update the app first.'

const fileSchema = z.object({
  app: z.literal(MARK.app),
  version: z.literal(MARK.version),
  ...savedShape,
  // Whatever could be typed in the app, and nothing else.
  links: z.record(
    z.string(),
    z.string().transform((link, context) => {
      const url = link && webAddress(link)
      if (url === null) context.addIssue('Not a web address')
      return url ?? z.NEVER
    })
  )
})

/** A built-in item comes with the app, so it can only be left out by marking it as deleted. */
function leaveOut(builtIn: Item[], saved: Exported, ids: string[]): Exported {
  let next = { links: saved.links, list: saved.list }
  for (const { id } of mergeList(builtIn, saved.list).items) {
    if (!ids.includes(id)) continue
    next = deleteItem(builtIn, next, id)
    // What the user typed for it stays out too.
    const changed = { ...next.list.changed }
    const links = { ...next.links }
    delete changed[id]
    delete links[id]
    next = { list: { ...next.list, changed }, links }
  }
  return { ...saved, ...next }
}

export function exportText(builtIn: Item[], saved: Exported, leftOut: string[] = []): string {
  const { links, list } = leaveOut(builtIn, saved, leftOut)
  return JSON.stringify({ ...MARK, links, list, ...lookOf(saved) }, null, 2)
}

/** Reads an exported file. It can come from anywhere, so nothing in it is trusted. */
export function readImport(builtIn: Item[], text: string): Exported | Problem {
  if (text.length > MAX_SIZE) return { error: DAMAGED }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { error: DAMAGED }
  }
  const mark = z.object({ app: z.literal(MARK.app), version: z.number() }).safeParse(json)
  if (mark.data && mark.data.version > MARK.version) return { error: NEWER }
  const { data } = fileSchema.safeParse(json)
  if (!data) return { error: DAMAGED }
  const ids = [...builtIn, ...data.list.added].map((item) => item.id)
  if (new Set(ids).size !== ids.length) return { error: DAMAGED }
  return { links: data.links, list: data.list, ...lookOf(data) }
}

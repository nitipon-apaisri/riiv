import { z } from 'zod'
import type { Problem } from '../shared/api'
import type { Item } from '../shared/catalog.schema'
import { mergeList } from '../shared/list'
import { lookOf } from '../shared/look'
import { deleteItem } from './edits'
import { webAddress } from './links'
import { savedShape, type Exported } from './store'

const MARK = { app: 'riiv', version: 1 } as const
/** Up to 0.1.0 the app was called Mac In Time. */
const appSchema = z.enum([MARK.app, 'mac-in-time'])
/** Far above any real list. */
export const MAX_SIZE = 1_000_000

const DAMAGED = "This isn't a list exported from RIIV, or it's damaged."
const NEWER = 'This list comes from a newer version of RIIV. Update the app first.'

const fileSchema = z.object({
  app: appSchema,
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
    if (ids.includes(id)) next = deleteItem(builtIn, next, id)
  }
  // What the user typed for an app that isn't in the file stays out too, also when it was deleted
  // before: the export form doesn't show those.
  const kept = new Set(mergeList(builtIn, next.list).items.map((item) => item.id))
  const only = <T>(all: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(all).filter(([id]) => kept.has(id)))
  const list = { ...next.list, changed: only(next.list.changed) }
  return { ...saved, list, links: only(next.links) }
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
  const mark = z.object({ app: appSchema, version: z.number() }).safeParse(json)
  if (mark.data && mark.data.version > MARK.version) return { error: NEWER }
  const { data } = fileSchema.safeParse(json)
  if (!data) return { error: DAMAGED }
  const ids = [...builtIn, ...data.list.added].map((item) => item.id)
  if (new Set(ids).size !== ids.length) return { error: DAMAGED }
  return { links: data.links, list: data.list, ...lookOf(data) }
}

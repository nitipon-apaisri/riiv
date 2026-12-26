import { z } from 'zod'
import type { Problem } from '../shared/api'
import type { Item } from '../shared/catalog.schema'
import { webAddress } from './links'
import { savedShape, type Saved } from './store'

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

export function exportText({ links, list, theme, opacity, blur, zoom }: Saved): string {
  return JSON.stringify({ ...MARK, links, list, theme, opacity, blur, zoom }, null, 2)
}

/** Reads an exported file. It can come from anywhere, so nothing in it is trusted. */
export function readImport(builtIn: Item[], text: string): Saved | Problem {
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
  const { links, list, theme, opacity, blur, zoom } = data
  return { links, list, theme, opacity, blur, zoom }
}

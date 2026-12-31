import { z } from 'zod'
import { itemSchema, type Item } from './catalog.schema'

const categorySchema = z.strictObject({ id: z.string().min(1), label: z.string().min(1).max(100) })
export type Category = z.infer<typeof categorySchema>

/** The built-in ones, in screen order. Command line is last because it is the longest. */
export const CATEGORIES: Category[] = [
  { id: 'essentials', label: 'Essentials' },
  { id: 'development', label: 'Development' },
  { id: 'ai', label: 'AI' },
  { id: 'browsers', label: 'Browsers' },
  { id: 'chat', label: 'Chat and mail' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'cli', label: 'Command line' }
]

/** What the user changed. Only the differences, so updates to the built-in list still arrive. */
export const editsSchema = z.strictObject({
  /** Their links are in `links`, like every link the user typed. */
  added: z.array(itemSchema.extend({ url: z.literal('') })).default([]),
  changed: z
    .record(
      z.string(),
      itemSchema.pick({ name: true, description: true, category: true }).partial()
    )
    .default({}),
  /** Built-in items only. All of them on a new list. */
  deleted: z.array(z.string()).default([]),
  /** On the list, but out of view. */
  hidden: z.array(z.string()).default([]),
  /** Item IDs in the user's order, deleted ones too. Missing until the user moves one. */
  order: z.array(z.string()).optional(),
  /** Missing until the user changes one. */
  categories: z
    .array(categorySchema)
    .min(1)
    .refine((all) => new Set(all.map((category) => category.id)).size === all.length)
    .optional()
})
export type Edits = z.infer<typeof editsSchema>
export const NO_EDITS: Edits = { added: [], changed: {}, deleted: [], hidden: [] }

const overlap = (a: string[] = [], b: string[] = []) => a.some((value) => b.includes(value))

/** Whether two sets of checks look for the same app or tool. */
export const sameItem = (a: Item['detect'], b: Item['detect']): boolean =>
  overlap(a.bundleIds, b.bundleIds) ||
  overlap(a.binaries, b.binaries) ||
  (!!a.brew && a.brew.type === b.brew?.type && a.brew.token === b.brew.token)

export type List = { categories: Category[]; items: Item[] }

export function mergeList(builtIn: Item[], edits: Edits): List {
  const items = [...builtIn, ...edits.added]
    .filter((item) => !edits.deleted.includes(item.id))
    .map((item) => ({ ...item, ...edits.changed[item.id] }))
  const { order } = edits
  if (order) {
    // One that came after the user's last move goes last.
    const place = ({ id }: Item) => (order.includes(id) ? order.indexOf(id) : order.length)
    items.sort((a, b) => place(a) - place(b))
  }
  const categories = [...(edits.categories ?? CATEGORIES)]
  // An item is never lost: a deleted category comes back when something is in it again.
  for (const { category: id } of items) {
    if (categories.some((category) => category.id === id)) continue
    categories.push(CATEGORIES.find((category) => category.id === id) ?? { id, label: id })
  }
  return { categories, items }
}

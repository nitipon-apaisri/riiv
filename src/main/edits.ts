import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Problem } from '../shared/api'
import { itemSchema, type Item } from '../shared/catalog.schema'
import { linkOf, type Links } from '../shared/link'
import { mergeList, sameItem, type Edits } from '../shared/list'
import { changeLink, LINK_ERROR } from './links'

type Saved = { list: Edits; links: Links }
type Change = Edits['changed'][string]

const name = z.string().trim().min(1, 'Enter a name').max(100)
const itemInput = z.strictObject({
  /** Null for a new one. */
  id: z.string().nullable(),
  /** For a new one only. Before the rest, as in the form, so its problem is shown first. */
  detect: itemSchema.shape.detect.optional(),
  name,
  description: z.string().trim().max(200),
  category: z.string(),
  link: z.string().max(2000)
})
const categoryInput = z.strictObject({ id: z.string().nullable(), label: name })

/** Reads a form. A wrong value in a field is a message for the user, anything else a bug. */
function parse<T>(schema: z.ZodType<T>, input: unknown): T | Problem {
  const { data, error } = schema.safeParse(input)
  if (!error) return data
  const [issue] = error.issues
  const field = issue?.path[0]
  if (typeof field !== 'string' || issue?.code === 'invalid_type') throw error
  return { error: issue!.message, field }
}

const isProblem = (value: object): value is Problem => 'error' in value

function requireCategory(builtIn: Item[], list: Edits, id: string): void {
  if (!mergeList(builtIn, list).categories.some((c) => c.id === id)) {
    throw new Error('No such category')
  }
}

/** Keeps only what differs from the item's own values. */
function withChange(builtIn: Item[], list: Edits, id: string, change: Change): Edits {
  const own = [...builtIn, ...list.added].find((item) => item.id === id)
  if (!own || list.deleted.includes(id)) throw new Error('No such item')
  const { [id]: before, ...changed } = list.changed
  const next = Object.entries({ ...before, ...change }).filter(
    ([key, value]) => value !== own[key as keyof Change]
  )
  if (next.length > 0) changed[id] = Object.fromEntries(next)
  return { ...list, changed }
}

export function saveItem(builtIn: Item[], saved: Saved, input: unknown): Saved | Problem {
  const form = parse(itemInput, input)
  if (isProblem(form)) return form
  const { detect, id: editing, ...fields } = form
  let { link, ...values } = fields
  requireCategory(builtIn, saved.list, values.category)

  let { list } = saved
  let id = editing
  if (id === null) {
    if (!detect) return { error: 'Choose an app', field: 'detect' }
    const twin = [...builtIn, ...list.added].find((item) => sameItem(item.detect, detect))
    if (twin && !list.deleted.includes(twin.id) && !list.hidden.includes(twin.id)) {
      const shown = list.changed[twin.id]?.name ?? twin.name
      return { error: `${shown} is already on your list`, field: 'detect' }
    }
    id = twin?.id ?? randomUUID()
    if (twin) {
      // It comes back. A field left empty means "as it was", not "clear it".
      list = { ...unhide(list, id), deleted: list.deleted.filter((other) => other !== id) }
      const before = { ...twin, ...list.changed[twin.id] }
      values = { ...values, description: values.description || before.description }
      link = link.trim() || linkOf(twin, saved.links)
    } else {
      list = { ...list, added: [...list.added, { id, ...values, url: '', detect }] }
    }
  }

  list = withChange(builtIn, list, id, values)
  const url = builtIn.find((item) => item.id === id)?.url ?? ''
  const links = changeLink(saved.links, { id, url }, link)
  return links ? { list, links } : { error: LINK_ERROR, field: 'link' }
}

/** All of them, or none when something is wrong with one. */
export function addItems(builtIn: Item[], saved: Saved, inputs: unknown): Saved | Problem {
  let next = saved
  for (const input of z.array(z.unknown()).parse(inputs)) {
    const edited = saveItem(builtIn, next, input)
    if (isProblem(edited)) return edited
    next = edited
  }
  return next
}

/** Puts an item before another one, or last when `before` is null. Without it, the order stays. */
export function moveItem(
  builtIn: Item[],
  saved: Saved,
  id: string,
  category: string,
  before?: string | null
): Saved {
  requireCategory(builtIn, saved.list, category)
  const list = withChange(builtIn, saved.list, id, { category })
  if (before === undefined) return { ...saved, list }
  // Deleted items keep their place, for when they are restored.
  const all = mergeList(builtIn, { ...list, deleted: [] }).items
  const order = all.map((item) => item.id).filter((other) => other !== id)
  const place = before === null ? order.length : order.indexOf(before)
  if (place < 0) throw new Error('No such item')
  order.splice(place, 0, id)
  return { ...saved, list: { ...list, order } }
}

const unhide = (list: Edits, id: string): Edits => ({
  ...list,
  hidden: list.hidden.filter((other) => other !== id)
})

/** Takes an item out of view, or back into it. It stays on the list. */
export function hideItem(builtIn: Item[], saved: Saved, id: string, hidden: boolean): Saved {
  if (!mergeList(builtIn, saved.list).items.some((item) => item.id === id)) {
    throw new Error('No such item')
  }
  const list = unhide(saved.list, id)
  return { ...saved, list: hidden ? { ...list, hidden: [...list.hidden, id] } : list }
}

/** A built-in item is only marked, so adding it again brings it back with its changes. */
export function deleteItem(builtIn: Item[], saved: Saved, id: string): Saved {
  const list = unhide(saved.list, id)
  if (!mergeList(builtIn, list).items.some((item) => item.id === id)) {
    throw new Error('No such item')
  }
  if (builtIn.some((item) => item.id === id)) {
    return { ...saved, list: { ...list, deleted: [...list.deleted, id] } }
  }
  const changed = { ...list.changed }
  const links = { ...saved.links }
  delete changed[id]
  delete links[id]
  const added = list.added.filter((item) => item.id !== id)
  const order = list.order && { order: list.order.filter((other) => other !== id) }
  return { list: { ...list, changed, added, ...order }, links }
}

/** Brings back every deleted built-in item. */
export function restoreItems(saved: Saved): Saved {
  return { ...saved, list: { ...saved.list, deleted: [] } }
}

export function saveCategory(builtIn: Item[], saved: Saved, input: unknown): Saved | Problem {
  const form = parse(categoryInput, input)
  if (isProblem(form)) return form
  const { id, label } = form
  const { categories } = mergeList(builtIn, saved.list)
  if (id !== null) requireCategory(builtIn, saved.list, id)
  if (categories.some((c) => c.id !== id && c.label.toLowerCase() === label.toLowerCase())) {
    return { error: `You already have a category called ${label}`, field: 'label' }
  }
  return {
    ...saved,
    list: {
      ...saved.list,
      categories:
        id === null
          ? [...categories, { id: randomUUID(), label }]
          : categories.map((c) => (c.id === id ? { id, label } : c))
    }
  }
}

/** Puts a category before another one, or last when `before` is null. */
export function moveCategory(
  builtIn: Item[],
  saved: Saved,
  id: string,
  before: string | null
): Saved {
  const { categories } = mergeList(builtIn, saved.list)
  const moved = categories.find((category) => category.id === id)
  const others = categories.filter((category) => category.id !== id)
  const place =
    before === null ? others.length : others.findIndex((category) => category.id === before)
  if (!moved || place < 0) throw new Error('No such category')
  others.splice(place, 0, moved)
  return { ...saved, list: { ...saved.list, categories: others } }
}

/** Its items go to `moveTo`, which can be null only when there are none. */
export function deleteCategory(
  builtIn: Item[],
  saved: Saved,
  id: string,
  moveTo: string | null
): Saved {
  requireCategory(builtIn, saved.list, id)
  const { categories, items } = mergeList(builtIn, saved.list)
  if (categories.length === 1) throw new Error('The last category stays')
  let next = saved
  for (const item of items.filter((i) => i.category === id)) {
    if (moveTo === null || moveTo === id) throw new Error('Its items need another category')
    next = moveItem(builtIn, next, item.id, moveTo)
  }
  return { ...next, list: { ...next.list, categories: categories.filter((c) => c.id !== id) } }
}

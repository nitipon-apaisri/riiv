import { expect, test } from 'vitest'
import catalog from '../catalog/catalog.json'
import {
  addItems,
  deleteCategory,
  deleteItem,
  hideItem,
  moveCategory,
  moveItem,
  restoreItems,
  saveCategory,
  saveItem
} from '../src/main/edits'
import type { Item } from '../src/shared/catalog.schema'
import { CATEGORIES, mergeList, NO_EDITS } from '../src/shared/list'

const git: Item = {
  id: 'git',
  name: 'Git',
  description: 'Version control',
  category: 'essentials',
  url: 'https://git-scm.com',
  detect: { binaries: ['git'] }
}
const figma: Item = {
  id: 'figma',
  name: 'Figma',
  description: 'Design',
  category: 'productivity',
  url: 'https://www.figma.com/',
  detect: { bundleIds: ['com.figma.Desktop'] }
}
const builtIn = [git, figma]
const start = { list: NO_EDITS, links: {} }
type Saved = Parameters<typeof saveItem>[1]

const obsidian = {
  id: null,
  name: ' Obsidian ',
  description: 'Notes',
  category: 'productivity',
  link: 'obsidian.md',
  detect: { bundleIds: ['md.obsidian'] }
}
const form = (item: Item, change = {}) => ({
  id: item.id,
  name: item.name,
  description: item.description,
  category: item.category,
  link: item.url,
  ...change
})

function ok(result: ReturnType<typeof saveItem>): Saved {
  if ('error' in result) throw new Error(result.error)
  return result
}
const items = (saved: Saved, from = builtIn) => mergeList(from, saved.list).items
const find = (saved: Saved, name: string, from = builtIn) =>
  items(saved, from).find((item) => item.name === name)

test('without edits, the list is the built-in one', () => {
  expect(mergeList(builtIn, NO_EDITS)).toEqual({ categories: CATEGORIES, items: builtIn })
})

test('every built-in item has a description and a category that exists', () => {
  const ids = CATEGORIES.map((category) => category.id)
  expect(catalog.filter((i) => !i.description || !ids.includes(i.category))).toEqual([])
})

test('adding an app keeps its link with the other links', () => {
  const saved = ok(saveItem(builtIn, start, obsidian))
  const added = find(saved, 'Obsidian')!
  expect(added).toMatchObject({ description: 'Notes', category: 'productivity', url: '' })
  expect(added.detect).toEqual({ bundleIds: ['md.obsidian'] })
  expect(saved.links).toEqual({ [added.id]: 'https://obsidian.md/' })
})

test('an app or tool already on the list is refused by name', () => {
  const app = { ...obsidian, detect: figma.detect }
  expect(saveItem(builtIn, start, app)).toEqual({
    error: 'Figma is already on your list',
    field: 'detect'
  })
  const tool = { ...obsidian, detect: { binaries: ['git'] } }
  expect(saveItem(builtIn, start, tool)).toMatchObject({ error: 'Git is already on your list' })
})

test('adding a deleted built-in app brings it back', () => {
  const deleted = deleteItem(builtIn, start, 'figma')
  expect(items(deleted)).toEqual([git])
  const back = ok(saveItem(builtIn, deleted, { ...obsidian, name: 'Fig', detect: figma.detect }))
  expect(back.list).toMatchObject({ added: [], deleted: [] })
  expect(find(back, 'Fig')).toMatchObject({ id: 'figma', url: figma.url })
})

test('an item is also known by its Homebrew name, of the same type', () => {
  const brew = { type: 'formula' as const, token: 'ripgrep' }
  const rg: Item = { ...git, id: 'rg', name: 'ripgrep', detect: { brew, binaries: ['rg'] } }
  expect(saveItem([rg], start, { ...obsidian, detect: { brew } })).toMatchObject({
    error: 'ripgrep is already on your list'
  })
  const other = { ...obsidian, detect: { brew: { ...brew, type: 'cask' } } }
  expect(items(ok(saveItem([rg], start, other)), [rg])).toHaveLength(2)
})

test('many are added at once, or none when one is wrong', () => {
  const tool = { ...obsidian, name: 'Zip', detect: { binaries: ['zip'] } }
  const saved = ok(addItems(builtIn, start, [obsidian, tool]))
  expect(items(saved).map((item) => item.name)).toEqual(['Git', 'Figma', 'Obsidian', 'Zip'])
  expect(addItems(builtIn, start, [obsidian, { ...tool, name: '' }])).toEqual({
    error: 'Enter a name',
    field: 'name'
  })
})

test('fields left empty when bringing one back keep its own text and link', () => {
  const deleted = deleteItem(builtIn, start, 'figma')
  const empty = { ...obsidian, name: 'Figma', description: '', link: ' ', detect: figma.detect }
  expect(ok(saveItem(builtIn, deleted, empty))).toEqual(start)
})

test('only what changed is saved, so the rest follows updates to the built-in list', () => {
  const saved = ok(saveItem(builtIn, start, form(git, { name: 'My Git' })))
  expect(saved).toEqual({ list: { ...NO_EDITS, changed: { git: { name: 'My Git' } } }, links: {} })
  const updated = [{ ...git, description: 'New text' }, figma, { ...figma, id: 'new', name: 'New' }]
  expect(items(saved, updated)).toMatchObject([
    { name: 'My Git', description: 'New text' },
    { name: 'Figma' },
    { name: 'New' }
  ])
  expect(ok(saveItem(builtIn, saved, form(git)))).toEqual(start)
})

test.each([
  ['no name', { name: '  ' }, 'name'],
  ['a script as its link', { link: 'javascript:alert(1)' }, 'link'],
  ['no app chosen', { detect: undefined }, 'detect'],
  ['no command', { detect: { binaries: [''] } }, 'detect'],
  ['a path as its command', { detect: { binaries: ['../../etc/x'] } }, 'detect'],
  ['a folder as its command', { detect: { binaries: ['..'] } }, 'detect']
])('an item with %s is refused', (_, change, field) => {
  expect(saveItem(builtIn, start, { ...obsidian, ...change })).toEqual({
    error: expect.any(String),
    field
  })
})

test.each([
  ['an unknown category', { ...obsidian, category: 'nope' }],
  ['an unknown item', form({ ...git, id: 'nope' })],
  ['another shape', { ...obsidian, extra: 1 }],
  ['no object', null]
])('%s throws, because no form can send it', (_, input) => {
  expect(() => saveItem(builtIn, start, input)).toThrow()
})

test('deleting an added app leaves nothing of it behind', () => {
  let saved = ok(saveItem(builtIn, start, obsidian))
  const { id } = find(saved, 'Obsidian')!
  saved = moveItem(builtIn, saved, id, 'chat')
  expect(deleteItem(builtIn, saved, id)).toEqual(start)
})

test('moving an app, and moving it back', () => {
  const moved = moveItem(builtIn, start, 'figma', 'development')
  expect(find(moved, 'Figma')!.category).toBe('development')
  expect(moveItem(builtIn, moved, 'figma', 'productivity')).toEqual(start)
  expect(() => moveItem(builtIn, start, 'figma', 'nope')).toThrow()
  expect(() => moveItem(builtIn, start, 'nope', 'chat')).toThrow()
})

test('putting an app before another one, or last', () => {
  const three = [git, figma, { ...figma, id: 'craft' }, { ...figma, id: 'steam' }]
  const order = (saved: Saved, from = three) =>
    items(saved, from)
      .filter((item) => item.category === 'productivity')
      .map((item) => item.id)
  let saved = moveItem(three, start, 'steam', 'productivity', 'figma')
  expect(order(saved)).toEqual(['steam', 'figma', 'craft'])
  saved = moveItem(three, saved, 'steam', 'productivity', null)
  expect(order(saved)).toEqual(['figma', 'craft', 'steam'])
  // From another category, straight to its place.
  saved = moveItem(three, saved, 'git', 'productivity', 'craft')
  expect(order(saved)).toEqual(['figma', 'git', 'craft', 'steam'])
  // One that is new in the built-in list goes last.
  expect(order(saved, [{ ...figma, id: 'new' }, ...three]).at(-1)).toBe('new')
  // One that is deleted and restored gets its place back.
  const gone = deleteItem(three, saved, 'git')
  expect(order(moveItem(three, gone, 'steam', 'productivity', 'figma'))).toEqual([
    'steam',
    'figma',
    'craft'
  ])
  expect(order(restoreItems(moveItem(three, gone, 'steam', 'productivity', 'figma')))).toEqual([
    'steam',
    'figma',
    'git',
    'craft'
  ])
  expect(() => moveItem(three, start, 'figma', 'productivity', 'nope')).toThrow()
})

test('a deleted app that was added leaves the order too', () => {
  let saved = ok(saveItem(builtIn, start, obsidian))
  const { id } = find(saved, 'Obsidian')!
  saved = moveItem(builtIn, saved, id, 'productivity', 'figma')
  expect(deleteItem(builtIn, saved, id).list.order).toEqual(['git', 'figma'])
})

test('adding and renaming a category', () => {
  let saved = ok(saveCategory(builtIn, start, { id: null, label: ' Games ' }))
  const games = mergeList(builtIn, saved.list).categories.at(-1)!
  expect(games.label).toBe('Games')
  saved = ok(saveCategory(builtIn, saved, { id: games.id, label: 'Play' }))
  expect(mergeList(builtIn, saved.list).categories.at(-1)).toEqual({ id: games.id, label: 'Play' })
  expect(saveCategory(builtIn, saved, { id: null, label: '' })).toHaveProperty('error')
  expect(saveCategory(builtIn, saved, { id: null, label: 'play' })).toHaveProperty('error')
  // Its own name in another case is not a clash.
  expect(saveCategory(builtIn, saved, { id: games.id, label: 'PLAY' })).not.toHaveProperty('error')
})

test('deleting a category moves its apps first', () => {
  expect(() => deleteCategory(builtIn, start, 'productivity', null)).toThrow()
  expect(() => deleteCategory(builtIn, start, 'productivity', 'productivity')).toThrow()
  const saved = deleteCategory(builtIn, start, 'productivity', 'chat')
  const list = mergeList(builtIn, saved.list)
  expect(list.categories.map((c) => c.id)).not.toContain('productivity')
  expect(find(saved, 'Figma')!.category).toBe('chat')
  // An empty one needs no other category.
  expect(deleteCategory(builtIn, start, 'ai', null).list.categories).toHaveLength(6)
})

test('the last category stays', () => {
  let saved: Saved = start
  for (const { id } of CATEGORIES.slice(1)) {
    saved = deleteCategory(builtIn, saved, id, 'essentials')
  }
  expect(mergeList(builtIn, saved.list).categories).toHaveLength(1)
  expect(() => deleteCategory(builtIn, saved, 'essentials', null)).toThrow()
})

test('a deleted category comes back when a later version puts an app in it', () => {
  const saved = deleteCategory(builtIn, start, 'ai', null)
  const updated = [...builtIn, { ...figma, id: 'new', category: 'ai' }]
  expect(mergeList(updated, saved.list).categories.at(-1)).toEqual({ id: 'ai', label: 'AI' })
})

test('restoring brings back every deleted built-in item, with its changes', () => {
  const moved = moveItem(builtIn, start, 'figma', 'chat')
  let saved = deleteItem(builtIn, moved, 'figma')
  saved = deleteItem(builtIn, saved, 'git')
  expect(items(saved)).toEqual([])
  expect(restoreItems(saved)).toEqual(moved)
})

test('hiding an app, and showing it again', () => {
  const hidden = hideItem(builtIn, hideItem(builtIn, start, 'git', true), 'git', true)
  expect(hidden.list.hidden).toEqual(['git'])
  expect(items(hidden)).toHaveLength(2)
  expect(hideItem(builtIn, hidden, 'git', false)).toEqual(start)
  expect(() => hideItem(builtIn, start, 'nope', true)).toThrow('No such item')
})

test('adding a hidden app again shows it', () => {
  const mine = ok(saveItem(builtIn, start, obsidian))
  const id = find(mine, 'Obsidian')!.id
  const hidden = hideItem(builtIn, mine, id, true)
  const back = ok(saveItem(builtIn, hidden, { ...obsidian, description: '', link: '' }))
  expect(back).toEqual(mine)
  expect(saveItem(builtIn, back, obsidian)).toMatchObject({ field: 'detect' })
})

test('a deleted app is not hidden when it is restored', () => {
  const deleted = deleteItem(builtIn, hideItem(builtIn, start, 'git', true), 'git')
  expect(restoreItems(deleted)).toEqual(start)
})

test('putting a category before another one, or last', () => {
  const order = (saved: Saved) => mergeList(builtIn, saved.list).categories.map((c) => c.id)
  const first = moveCategory(builtIn, start, 'cli', 'essentials')
  expect(order(first).slice(0, 2)).toEqual(['cli', 'essentials'])
  expect(order(moveCategory(builtIn, first, 'cli', null))).toEqual(CATEGORIES.map((c) => c.id))
  expect(() => moveCategory(builtIn, start, 'nope', null)).toThrow('No such category')
  expect(() => moveCategory(builtIn, start, 'cli', 'nope')).toThrow('No such category')
})

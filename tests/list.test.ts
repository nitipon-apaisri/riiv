import { expect, test } from 'vitest'
import { countTabs, groupItems, hiddenItems, summary } from '../src/renderer/src/lib/list'
import type { Item } from '../src/shared/catalog.schema'
import { CATEGORIES } from '../src/shared/list'
import type { Status } from '../src/shared/types'

const item = (id: string, category: Item['category'], description = ''): Item => ({
  id,
  name: id.toUpperCase(),
  description,
  category,
  url: '',
  detect: { binaries: [id] }
})

const items = [
  item('git', 'essentials', 'Version control'),
  item('rg', 'cli', 'Fast text search'),
  item('gh', 'cli'),
  item('line', 'chat'),
  item('new', 'chat')
]
const statuses: Record<string, Status> = {
  git: { state: 'installed', source: 'system' },
  rg: { state: 'installed', source: 'homebrew' },
  gh: { state: 'missing' },
  line: { state: 'error', error: 'Took too long' }
}
const list = { items, categories: CATEGORIES, hidden: [] as string[] }
const ids = (tab: 'all' | 'missing' | 'installed', query = '') =>
  groupItems(list, statuses, tab, query, 'mine')
    .filter((g) => g.items.length > 0)
    .map((g) => [g.label, g.items.map((i) => i.id)])

test('counts: an error or an unchecked item is only under All', () => {
  expect(countTabs(items, statuses)).toEqual({ all: 5, missing: 1, installed: 2 })
  expect(countTabs(items, {})).toEqual({ all: 5, missing: 0, installed: 0 })
})

test('the summary mentions failed checks and hidden rows only when there are any', () => {
  expect(summary(items, statuses, 5)).toBe('2 installed, 1 missing, 1 couldn’t be checked')
  expect(summary(items.slice(0, 3), statuses, 1)).toBe('2 installed, 1 missing, showing 1')
})

test('groups keep their order, with Command line last', () => {
  expect(ids('all')).toEqual([
    ['Essentials', ['git']],
    ['Chat and mail', ['line', 'new']],
    ['Command line', ['rg', 'gh']]
  ])
})

test('an empty category shows only in the whole list, to have somewhere to drop', () => {
  const labels = (tab: 'all' | 'missing', query: string) =>
    groupItems(list, statuses, tab, query, 'mine').map((g) => g.label)
  expect(labels('all', ' ')).toEqual(CATEGORIES.map((c) => c.label))
  expect(labels('missing', '')).toEqual(['Command line'])
  expect(labels('all', 'git')).toEqual(['Essentials'])
})

test('tabs and search narrow the rows', () => {
  expect(ids('missing')).toEqual([['Command line', ['gh']]])
  expect(ids('installed', '  TEXT ')).toEqual([['Command line', ['rg']]])
  expect(ids('all', 'zzz')).toEqual([])
})

test('progress counts the whole group, not only the rows shown', () => {
  expect(groupItems(list, statuses, 'missing', '', 'mine')[0]).toMatchObject({
    installed: 1,
    total: 2
  })
})

test('hidden apps are not shown or counted, and a category with only those leaves the view', () => {
  const hiding = { ...list, hidden: ['git', 'rg'] }
  const groups = groupItems(hiding, statuses, 'all', '', 'mine')
  expect(groups.map((g) => g.id)).not.toContain('essentials')
  // An empty one stays.
  expect(groups.map((g) => g.id)).toContain('browsers')
  expect(groups.at(-1)).toMatchObject({ id: 'cli', installed: 0, total: 1 })
  expect(hiddenItems(hiding, statuses, '', 'mine').map((i) => i.id)).toEqual(['git', 'rg'])
  expect(hiddenItems(hiding, statuses, ' TEXT', 'mine').map((i) => i.id)).toEqual(['rg'])
})

test.each([
  ['mine', ['d', 'b', 'e', 'c', 'a']],
  ['name', ['a', 'b', 'c', 'd', 'e']],
  // Two that are equal keep the user's order.
  ['missing', ['e', 'a', 'b', 'd', 'c']]
] as const)('sorted by %s', (sort, order) => {
  const cli = ['d', 'b', 'e', 'c', 'a'].map((id) => item(id, 'cli'))
  const states: Record<string, Status> = {
    a: { state: 'missing' },
    b: { state: 'error' },
    c: { state: 'installed' },
    d: { state: 'installed' },
    e: { state: 'missing' }
  }
  const shown = (statuses: Record<string, Status>) =>
    groupItems({ ...list, items: cli }, statuses, 'all', '', sort)
      .find((g) => g.id === 'cli')!
      .items.map((i) => i.id)
  expect(shown(states)).toEqual(order)
  // Before the first check, a status can't move anything.
  if (sort === 'missing') expect(shown({})).toEqual(['d', 'b', 'e', 'c', 'a'])
})

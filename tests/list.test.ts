import { expect, test } from 'vitest'
import { countTabs, groupItems, statusLabel, summary } from '../src/renderer/src/lib/list'
import type { Item } from '../src/shared/catalog.schema'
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
const ids = (tab: 'all' | 'missing' | 'installed', query = '') =>
  groupItems(items, statuses, tab, query).map((g) => [g.label, g.items.map((i) => i.id)])

test('counts: an error or an unchecked item is only under All', () => {
  expect(countTabs(items, statuses)).toEqual({ all: 5, missing: 1, installed: 2 })
  expect(countTabs(items, {})).toEqual({ all: 5, missing: 0, installed: 0 })
})

test('the summary mentions failed checks and hidden rows only when there are any', () => {
  expect(summary(items, statuses, 5)).toBe("2 installed, 1 missing, 1 couldn't be checked")
  expect(summary(items.slice(0, 3), statuses, 1)).toBe('2 installed, 1 missing, showing 1')
})

test('groups keep their order, with Command line last', () => {
  expect(ids('all')).toEqual([
    ['Essentials', ['git']],
    ['Chat and mail', ['line', 'new']],
    ['Command line', ['rg', 'gh']]
  ])
})

test('tabs and search narrow the rows, and empty groups go', () => {
  expect(ids('missing')).toEqual([['Command line', ['gh']]])
  expect(ids('installed', '  TEXT ')).toEqual([['Command line', ['rg']]])
  expect(ids('all', 'zzz')).toEqual([])
})

test('progress counts the whole group, not only the rows shown', () => {
  expect(groupItems(items, statuses, 'missing', '')[0]).toMatchObject({ installed: 1, total: 2 })
})

test.each([
  [undefined, 'Checking'],
  [{ state: 'missing' }, 'Missing'],
  [{ state: 'error', error: 'x' }, "Couldn't check"],
  [{ state: 'installed' }, 'Installed'],
  [{ state: 'installed', source: 'homebrew' }, 'Homebrew'],
  [{ state: 'installed', source: 'appstore' }, 'App Store'],
  [{ state: 'installed', source: 'manual' }, 'Added by hand'],
  [{ state: 'installed', source: 'system' }, 'Apple']
] as [Status | undefined, string][])('%o reads as %s', (status, label) => {
  expect(statusLabel(status)).toBe(label)
})

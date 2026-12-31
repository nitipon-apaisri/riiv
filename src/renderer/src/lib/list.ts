import type { Item } from '../../../shared/catalog.schema'
import type { List } from '../../../shared/list'
import type { Sort } from '../../../shared/look'
import type { Status } from '../../../shared/types'

type Statuses = Record<string, Status>
export type Tab = 'all' | 'missing' | 'installed'

export type Group = { id: string; label: string; items: Item[]; installed: number; total: number }

const countState = (items: Item[], statuses: Statuses, state: Status['state']): number =>
  items.filter((item) => statuses[item.id]?.state === state).length

export const countTabs = (items: Item[], statuses: Statuses): Record<Tab, number> => ({
  all: items.length,
  missing: countState(items, statuses, 'missing'),
  installed: countState(items, statuses, 'installed')
})

type Shown = List & { hidden: string[] }

export const inView = ({ items, hidden }: Pick<Shown, 'items' | 'hidden'>): Item[] =>
  items.filter((item) => !hidden.includes(item.id))

const matches = (item: Item, query: string): boolean =>
  `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase())

const RANK = { missing: 0, error: 1, checking: 1, installed: 2 }

/** The user's own order stays where two are equal, and until the first check ends. */
function sorted(items: Item[], statuses: Statuses, sort: Sort): Item[] {
  if (sort === 'mine') return items
  const rank = ({ id }: Item) => RANK[statuses[id]?.state ?? 'checking']
  return items.toSorted((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name) : rank(a) - rank(b)
  )
}

export function groupItems(
  list: Shown,
  statuses: Statuses,
  tab: Tab,
  query: string,
  sort: Sort
): Group[] {
  const visible = inView(list)
  const groups = list.categories.map(({ id, label }) => {
    const all = visible.filter((item) => item.category === id)
    const found = all.filter(
      (item) => (tab === 'all' || statuses[item.id]?.state === tab) && matches(item, query)
    )
    return {
      id,
      label,
      installed: countState(all, statuses, 'installed'),
      total: all.length,
      items: sorted(found, statuses, sort)
    }
  })
  // In the whole list an empty category stays, so an app can be dropped on it. One whose apps are
  // all hidden is not empty.
  const isEmpty = (id: string) => !list.items.some((item) => item.category === id)
  return groups.filter(
    (g) => g.items.length > 0 || (tab === 'all' && !query.trim() && isEmpty(g.id))
  )
}

/** The hidden items that a search finds, or all of them without one. */
export const hiddenItems = (list: Shown, statuses: Statuses, query: string, sort: Sort): Item[] =>
  sorted(
    list.items.filter((item) => list.hidden.includes(item.id) && matches(item, query)),
    statuses,
    sort
  )

/** Read out by screen readers when a check ends or the rows change. */
export function summary(items: Item[], statuses: Statuses, shown: number): string {
  const failed = countState(items, statuses, 'error')
  const { installed, missing } = countTabs(items, statuses)
  const parts = [`${installed} installed`, `${missing} missing`]
  if (failed) parts.push(`${failed} couldn’t be checked`)
  if (shown < items.length) parts.push(`showing ${shown}`)
  return parts.join(', ')
}

/** Where an installed app came from. */
export const SOURCES = {
  homebrew: 'Homebrew',
  appstore: 'App Store',
  manual: 'Added by hand',
  system: 'Apple'
}

export const STATES = {
  installed: 'Installed',
  missing: 'Not installed',
  error: 'Couldn’t check',
  checking: 'Checking'
}

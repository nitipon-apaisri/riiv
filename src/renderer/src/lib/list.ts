import type { Item } from '../../../shared/catalog.schema'
import type { List } from '../../../shared/list'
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

export function groupItems(
  { items, categories }: List,
  statuses: Statuses,
  tab: Tab,
  query: string
): Group[] {
  const text = query.trim().toLowerCase()
  const groups = categories.map(({ id, label }) => {
    const all = items.filter((item) => item.category === id)
    return {
      id,
      label,
      installed: countState(all, statuses, 'installed'),
      total: all.length,
      items: all.filter(
        (item) =>
          (tab === 'all' || statuses[item.id]?.state === tab) &&
          `${item.name} ${item.description}`.toLowerCase().includes(text)
      )
    }
  })
  // In the whole list an empty category stays, so an app can be dropped on it.
  return groups.filter((g) => g.items.length > 0 || (tab === 'all' && !text && g.total === 0))
}

/** Read out by screen readers when a check ends or the rows change. */
export function summary(items: Item[], statuses: Statuses, shown: number): string {
  const failed = countState(items, statuses, 'error')
  const { installed, missing } = countTabs(items, statuses)
  const parts = [`${installed} installed`, `${missing} missing`]
  if (failed) parts.push(`${failed} couldn't be checked`)
  if (shown < items.length) parts.push(`showing ${shown}`)
  return parts.join(', ')
}

const SOURCES = {
  homebrew: 'Homebrew',
  appstore: 'App Store',
  manual: 'Added by hand',
  system: 'Apple'
}

export function statusLabel(status: Status | undefined): string {
  switch (status?.state) {
    case 'installed':
      return status.source ? SOURCES[status.source] : 'Installed'
    case 'missing':
      return 'Missing'
    case 'error':
      return "Couldn't check"
    default:
      return 'Checking'
  }
}

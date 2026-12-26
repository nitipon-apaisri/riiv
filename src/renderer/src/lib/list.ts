import type { Item } from '../../../shared/catalog.schema'
import type { Status } from '../../../shared/types'

type Statuses = Record<string, Status>
export type Tab = 'all' | 'missing' | 'installed'

/** In screen order. Command line is last because it is the longest, which evens out the columns. */
const GROUPS: [Item['category'], string][] = [
  ['essentials', 'Essentials'],
  ['development', 'Development'],
  ['ai', 'AI'],
  ['browsers', 'Browsers'],
  ['chat', 'Chat and mail'],
  ['productivity', 'Productivity'],
  ['cli', 'Command line']
]

export type Group = { label: string; items: Item[]; installed: number; total: number }

const countState = (items: Item[], statuses: Statuses, state: Status['state']): number =>
  items.filter((item) => statuses[item.id]?.state === state).length

export const countTabs = (items: Item[], statuses: Statuses): Record<Tab, number> => ({
  all: items.length,
  missing: countState(items, statuses, 'missing'),
  installed: countState(items, statuses, 'installed')
})

export function groupItems(items: Item[], statuses: Statuses, tab: Tab, query: string): Group[] {
  const text = query.trim().toLowerCase()
  return GROUPS.map(([category, label]) => {
    const all = items.filter((item) => item.category === category)
    return {
      label,
      installed: countState(all, statuses, 'installed'),
      total: all.length,
      items: all.filter(
        (item) =>
          (tab === 'all' || statuses[item.id]?.state === tab) &&
          `${item.name} ${item.description}`.toLowerCase().includes(text)
      )
    }
  }).filter((group) => group.items.length > 0)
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

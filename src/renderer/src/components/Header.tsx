import type { Sort } from '@shared/look'
import { glide } from '../glide'
import { countTabs, inView, type Tab } from '../lib/list'
import { changeLook, useStore } from '../store'
import { Icon } from './Icon'

const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['missing', 'Missing'],
  ['installed', 'Installed']
]

const SORT_LABELS: Record<Sort, string> = {
  mine: 'My order',
  name: 'Name',
  missing: 'Missing first'
}

/** The Mac's own menu, under an icon. */
function SortMenu() {
  const sort = useStore((s) => s.look.sort)
  return (
    <span className="no-drag relative grid flex-none place-items-center">
      <select
        aria-label="Sort"
        title={`Sort: ${SORT_LABELS[sort]}`}
        value={sort}
        onChange={(event) => {
          const next = event.target.value as Sort
          glide(() => changeLook({ sort: next }))
        }}
        // The indent pushes the chosen word out of the button.
        className={`size-8.5 appearance-none overflow-hidden rounded-[10px] indent-10 hover:bg-secondary ${
          sort === 'mine' ? 'bg-card' : 'bg-secondary'
        }`}
      >
        {Object.entries(SORT_LABELS).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <Icon name="sort" size={18} className="pointer-events-none absolute" />
    </span>
  )
}

export function Header() {
  const { items, hidden, statuses, checking, tab, query, view } = useStore()
  const counts = countTabs(inView({ items, hidden }), statuses)
  return (
    <header className="drag flex h-13 flex-none items-center gap-4 pr-3 pl-20">
      {/* Balances the right side, so the search sits in the middle. Never narrower than the window buttons.
          The search gives way first, by twice the width of the right side. */}
      <div className="-ml-16 min-w-16 flex-1" />
      <label className="no-drag flex h-8.5 w-[min(23.75rem,100vw-43.75rem)] min-w-24 items-center gap-2.25 rounded-[10px] bg-card px-3 text-muted-foreground">
        <Icon name="search" className="size-3.5" />
        <input
          type="search"
          aria-label="Search my list"
          placeholder="Search apps and tools"
          value={query}
          onChange={(event) => useStore.setState({ query: event.target.value, view: 'list' })}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <div className="flex flex-1 justify-end gap-2">
        <div
          role="group"
          aria-label="Show"
          className="no-drag flex gap-0.5 rounded-[10px] bg-card p-0.75"
        >
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === 'list' && tab === id}
              onClick={() => useStore.setState({ tab: id, view: 'list' })}
              className="h-7 rounded-[7px] px-3 text-[12px] font-medium whitespace-nowrap text-muted-foreground tabular-nums aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              {label} {counts[id]}
            </button>
          ))}
        </div>
        <SortMenu />
        <button
          type="button"
          aria-label="Check again"
          title="Check again"
          onClick={() => void window.api.check()}
          className="no-drag grid size-8.5 flex-none place-items-center rounded-[10px] bg-card hover:bg-secondary"
        >
          <Icon name="refresh" size={18} className={checking ? 'motion-safe:animate-spin' : ''} />
        </button>
      </div>
    </header>
  )
}

import { countTabs, type Tab } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'

const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['missing', 'Missing'],
  ['installed', 'Installed']
]

export function Header() {
  const { items, statuses, checking, tab, query, view } = useStore()
  const counts = countTabs(items, statuses)
  return (
    <header className="drag flex h-13 flex-none items-center gap-4 pr-3 pl-20">
      {/* Balances the right side, so the search sits in the middle. Never narrower than the window buttons.
          The search gives way first, by twice the width of the right side. */}
      <div className="-ml-16 min-w-16 flex-1" />
      <label className="no-drag flex h-8.5 w-[min(23.75rem,100vw-38.5rem)] min-w-30 items-center gap-2.25 rounded-[10px] bg-card px-3 text-muted-foreground">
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

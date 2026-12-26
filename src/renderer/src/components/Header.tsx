import { countTabs, type Tab } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'

const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['missing', 'Missing'],
  ['installed', 'Installed']
]

export function Header() {
  const { items, statuses, tab, query } = useStore()
  const counts = countTabs(items, statuses)
  return (
    <header className="drag flex h-13 flex-none items-center gap-4 pr-3 pl-20">
      {/* Balances the tabs and the window buttons, so the search sits in the middle. */}
      <div className="-ml-16 flex-1" />
      <label className="no-drag flex h-8.5 w-95 min-w-40 items-center gap-2.25 rounded-[10px] bg-card px-3 text-muted-foreground focus-within:outline-2 focus-within:outline-ring">
        <Icon name="search" className="size-3.5" />
        <input
          type="search"
          aria-label="Search my list"
          placeholder="Search apps and tools"
          value={query}
          onChange={(event) => useStore.setState({ query: event.target.value })}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <div className="flex flex-1 justify-end">
        <div
          role="group"
          aria-label="Show"
          className="no-drag flex gap-0.5 rounded-[10px] bg-card p-0.75"
        >
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => useStore.setState({ tab: id })}
              className="h-7 rounded-[7px] px-3 text-[12px] font-medium whitespace-nowrap text-muted-foreground tabular-nums aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              {label} {counts[id]}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

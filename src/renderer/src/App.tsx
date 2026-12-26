import { Header } from './components/Header'
import { ItemRow } from './components/ItemRow'
import { Rail } from './components/Rail'
import { groupItems, summary } from './lib/list'
import { useStore } from './store'

export function App() {
  const { items, statuses, checking, tab, query } = useStore()
  const groups = groupItems(items, statuses, tab, query)
  const shown = groups.reduce((sum, group) => sum + group.items.length, 0)
  // Before the first check ends, the other tabs are empty because nothing is known yet.
  const known = tab === 'all' || Object.keys(statuses).length > 0
  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="flex min-h-0 flex-1 pr-2 pb-2">
        <Rail />
        <main className="min-w-0 flex-1 overflow-y-auto rounded-xl bg-card px-3.5 py-5">
          <p role="status" className="sr-only">
            {checking ? 'Checking' : summary(items, statuses, shown)}
          </p>
          <div className="columns-[380px_2] gap-6">
            {groups.map((group) => (
              <section key={group.label} className="break-inside-avoid pb-5">
                <div className="flex items-center gap-3 px-2.5 pb-2">
                  <h2 className="font-semibold">{group.label}</h2>
                  <progress
                    aria-label={`${group.label} installed`}
                    value={group.installed}
                    max={group.total}
                    className="h-0.75 min-w-0 flex-1"
                  />
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    {group.installed}/{group.total}
                  </span>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <ItemRow key={item.id} item={item} status={statuses[item.id]} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {items.length > 0 && known && shown === 0 && (
            <p className="px-2.5 text-muted-foreground">
              Nothing matches. Clear the search or pick another tab.
            </p>
          )}
        </main>
      </div>
    </div>
  )
}

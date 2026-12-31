import { lazy, Suspense, useState, type ReactNode } from 'react'
import { AddMenu } from './components/AddMenu'
import { CategoryForm } from './components/CategoryForm'
import { Group } from './components/Group'
import { ExportForm } from './components/ExportForm'
import type { Layout } from '@shared/look'
import { Guide } from './components/Guide'
import { Header } from './components/Header'
import { Hidden } from './components/Hidden'
import { ImportForm } from './components/ImportForm'
import { ItemForm } from './components/ItemForm'
import { TableHead } from './components/ItemRow'
import { Rail } from './components/Rail'
import { ScanForm } from './components/ScanForm'
import { Sections, Settings } from './components/settings/Settings'
import { groupItems, hiddenItems, inView, summary } from './lib/list'
import { useStore } from './store'

/** Read from disk when it is first shown, so it doesn't slow down the launch. */
const Terminal = lazy(async () => ({ default: (await import('./components/Terminal')).Terminal }))

/** A new one for every tab, so it starts at its top and fades in. Search results don't fade. */
function Page({ children }: { children: ReactNode }) {
  const [searching] = useState(() => useStore.getState().query !== '')
  const isList = useStore((s) => s.view === 'list')
  return (
    // The panel is around the page, or the soft edges of the list would fade the panel too.
    <div className="flex min-h-0 min-w-0 flex-1 rounded-xl bg-card [container-type:size]">
      <main
        tabIndex={-1}
        // The list ends above the round button.
        className={`min-w-0 flex-1 overflow-y-auto rounded-xl px-3.5 pt-3 outline-none ${
          isList ? 'soft-edges pb-18' : 'pb-5'
        }`}
      >
        <div className={searching ? '' : 'motion-safe:animate-appear'}>{children}</div>
      </main>
    </div>
  )
}

/** Around the categories, in each layout. */
const LIST: Record<Layout, string> = {
  list: 'columns-[380px_2] gap-6',
  cards: '',
  'icon-grid': 'flex flex-wrap gap-x-5',
  table: '@container'
}

export function App() {
  const {
    items,
    categories,
    hidden,
    look,
    statuses,
    checking,
    tab,
    query,
    view,
    section,
    form,
    problem,
    moved,
    terminal
  } = useStore()
  const list = { items, categories, hidden }
  const groups = groupItems(list, statuses, tab, query, look.sort)
  const outOfView = tab === 'all' ? hiddenItems(list, statuses, query, look.sort) : []
  const shown = groups.reduce((sum, group) => sum + group.items.length, 0)
  // Before the first check ends, the other tabs are empty because nothing is known yet.
  const known = tab === 'all' || Object.keys(statuses).length > 0
  return (
    <div className="flex h-screen flex-col">
      <Header />
      {problem && (
        <p role="alert" className="mx-auto mb-2 w-fit rounded-lg bg-card px-3 py-1">
          {problem}
        </p>
      )}
      <div className="flex min-h-0 flex-1 pr-2 pb-2">
        <Rail />
        {/* Outside the page, which is a new one for every tab, or it would not be read out. */}
        <p role="status" className="sr-only">
          {checking ? 'Checking' : summary(inView(list), statuses, shown)}
        </p>
        <p aria-live="polite" className="sr-only">
          {moved}
        </p>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="relative flex min-h-0 flex-1 gap-2 max-md:flex-col">
            {/* Before the list, or the keyboard would reach it only after every row. */}
            {view === 'list' && <AddMenu />}
            {view === 'settings' && <Sections />}
            <Page key={`${view} ${view === 'settings' ? section : tab}`}>
              {view === 'settings' ? (
                <Settings />
              ) : (
                <>
                  {/* There is always a category, so without one the list is still loading. */}
                  {items.length === 0 && categories.length > 0 && (
                    <p className="px-2.5 pb-3 text-muted-foreground">
                      Your list is empty. Scan this Mac or add an app with the plus at the bottom
                      right, or import a list in Settings. New to RIIV?{' '}
                      <button
                        type="button"
                        onClick={() => useStore.setState({ form: { kind: 'guide' } })}
                        className="rounded-sm text-foreground underline underline-offset-2"
                      >
                        Getting started
                      </button>
                    </p>
                  )}
                  <div className={LIST[look.layout]}>
                    {look.layout === 'table' && shown > 0 && <TableHead />}
                    {groups.map((group, index) => (
                      <Group key={group.id} groups={groups} index={index} />
                    ))}
                  </div>
                  {outOfView.length > 0 && <Hidden items={outOfView} searching={!!query.trim()} />}
                  {items.length > 0 && known && shown + outOfView.length === 0 && (
                    <p className="px-2.5 text-muted-foreground">
                      Nothing matches. Clear the search or pick another tab.
                    </p>
                  )}
                </>
              )}
            </Page>
          </div>
          {terminal && (
            <Suspense>
              <Terminal />
            </Suspense>
          )}
        </div>
      </div>
      {form?.kind === 'guide' && <Guide />}
      {form?.kind === 'import' && <ImportForm />}
      {form?.kind === 'export' && <ExportForm />}
      {form?.kind === 'scan' && <ScanForm />}
      {form?.kind === 'item' && (
        <ItemForm
          item={items.find((item) => item.id === form.id)}
          focus={form.focus}
          initialProblem={form.problem}
        />
      )}
      {form?.kind === 'category' && (
        <CategoryForm category={categories.find((category) => category.id === form.id)} />
      )}
    </div>
  )
}

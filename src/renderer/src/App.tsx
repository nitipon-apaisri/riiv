import { useState, type ReactNode } from 'react'
import { AddChoice } from './components/AddChoice'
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
import { Sections, Settings } from './components/settings/Settings'
import { groupItems, hiddenItems, inView, summary } from './lib/list'
import { useStore } from './store'

/** A new one for every tab, so it starts at its top and fades in. Search results don't fade. */
function Page({ children }: { children: ReactNode }) {
  const [searching] = useState(() => useStore.getState().query !== '')
  return (
    <main
      tabIndex={-1}
      className="min-h-0 min-w-0 flex-1 overflow-y-auto rounded-xl bg-card px-3.5 pt-3 pb-5 outline-none"
    >
      <div className={searching ? '' : 'motion-safe:animate-appear'}>{children}</div>
    </main>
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
    moved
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
        <div className="flex min-w-0 flex-1 gap-2 max-md:flex-col">
          {view === 'settings' && <Sections />}
          <Page key={`${view} ${view === 'settings' ? section : tab}`}>
            {view === 'settings' ? (
              <Settings />
            ) : (
              <>
                {/* There is always a category, so without one the list is still loading. */}
                {items.length === 0 && categories.length > 0 && (
                  <p className="px-2.5 pb-3 text-muted-foreground">
                    Your list is empty. Add an app with the plus at the left, or import a list in
                    Settings.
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
      </div>
      {form?.kind === 'guide' && <Guide />}
      {form?.kind === 'choice' && <AddChoice />}
      {form?.kind === 'import' && <ImportForm />}
      {form?.kind === 'export' && <ExportForm />}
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

import { AddChoice } from './components/AddChoice'
import { CategoryForm } from './components/CategoryForm'
import { Group } from './components/Group'
import { Header } from './components/Header'
import { ImportForm } from './components/ImportForm'
import { ItemForm } from './components/ItemForm'
import { Rail } from './components/Rail'
import { Settings } from './components/Settings'
import { groupItems, summary } from './lib/list'
import { useStore } from './store'

export function App() {
  const { items, categories, statuses, checking, tab, query, view, form, problem } = useStore()
  const groups = groupItems({ items, categories }, statuses, tab, query)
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
        <main
          // Each page starts at its top.
          key={view}
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-y-auto rounded-xl bg-card px-3.5 pt-3 pb-5 outline-none"
        >
          <p role="status" className="sr-only">
            {checking ? 'Checking' : summary(items, statuses, shown)}
          </p>
          {view === 'settings' ? (
            <Settings />
          ) : (
            <>
              <div className="columns-[380px_2] gap-6">
                {groups.map((group) => (
                  <Group key={group.id} group={group} />
                ))}
              </div>
              {items.length > 0 && known && shown === 0 && (
                <p className="px-2.5 text-muted-foreground">
                  Nothing matches. Clear the search or pick another tab.
                </p>
              )}
            </>
          )}
        </main>
      </div>
      {form?.kind === 'choice' && <AddChoice />}
      {form?.kind === 'import' && <ImportForm />}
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

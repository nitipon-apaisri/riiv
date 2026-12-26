import { useState } from 'react'
import type { Problem } from '@shared/api'
import type { Category } from '@shared/list'
import { useStore } from '../store'
import { SmallIcon } from './ItemIcon'
import { ShowButton } from './ItemRow'
import { Button, closeForm, DeleteButton, Dialog, Field, Select, submit } from './Dialog'

/** Adds a category, or renames or deletes one. */
export function CategoryForm({ category }: { category?: Category }) {
  const others = useStore((s) => s.categories).filter((c) => c.id !== category?.id)
  const { items, hidden, problem: failed } = useStore()
  const all = items.filter((item) => item.category === category?.id)
  const count = all.length
  const outOfView = all.filter((item) => hidden.includes(item.id))
  const [label, setLabel] = useState(category?.label ?? '')
  const [moveTo, setMoveTo] = useState(others[0]?.id ?? '')
  const [problem, setProblem] = useState<Problem | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function showAll(): Promise<void> {
    try {
      for (const { id } of outOfView) useStore.setState(await window.api.hideItem(id, false))
      useStore.setState({ problem: null })
      document.querySelector<HTMLElement>('dialog [data-focus]')?.focus()
    } catch {
      useStore.setState({ problem: "Couldn't show these apps. Try again." })
    }
  }

  if (category && deleting) {
    return (
      <Dialog title={`Delete the category ${category.label}?`}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit(window.api.deleteCategory(category.id, count ? moveTo : null)).then(
              setProblem
            )
          }}
        >
          {count > 0 && (
            <Field label={`Move its ${count === 1 ? 'item' : `${count} items`} to`}>
              {(control) => (
                <Select
                  {...control}
                  autoFocus
                  value={moveTo}
                  onChange={(event) => setMoveTo(event.target.value)}
                >
                  {others.map((other) => (
                    <option key={other.id} value={other.id}>
                      {other.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {problem && (
            <p role="alert" className="pb-3 text-[12px]">
              {problem.error}
            </p>
          )}
          <div className="flex justify-end gap-1.5 pt-1">
            <Button autoFocus={count === 0} onClick={() => closeForm()}>
              Cancel
            </Button>
            <Button danger type="submit">
              Delete
            </Button>
          </div>
        </form>
      </Dialog>
    )
  }

  return (
    <Dialog
      title={category ? 'Edit category' : 'Add category'}
      note={count > 0 ? `${count} ${count === 1 ? 'app' : 'apps'}` : undefined}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit(window.api.saveCategory({ id: category?.id ?? null, label })).then(setProblem)
        }}
      >
        <Field label="Name" hideLabel error={problem?.error}>
          {(control) => (
            <input
              {...control}
              data-focus
              placeholder="Name"
              className={`${control.className} h-9! text-[14px]`}
              maxLength={100}
              value={label}
              onChange={(event) => {
                setLabel(event.target.value)
                setProblem(null)
              }}
            />
          )}
        </Field>
        {outOfView.length > 0 && (
          <section aria-label="Hidden from the list" className="pt-2 pb-3">
            <div className="flex h-7.5 items-start text-[12px] font-medium">
              <h3 className="flex-1 leading-6 text-muted-foreground">Hidden from the list</h3>
              {outOfView.length > 1 && (
                <button
                  type="button"
                  onClick={() => void showAll()}
                  className="-mr-2 h-6 rounded-md px-2 hover:bg-secondary"
                >
                  Show all
                </button>
              )}
            </div>
            {/* A long list ends in the middle of a row, to show that there is more. */}
            <ul className="max-h-56 overflow-y-auto rounded-[10px] bg-accent p-1">
              {outOfView.map((item) => (
                <li
                  key={item.id}
                  className="flex h-10 items-center gap-2.5 rounded-[7px] pr-1.5 pl-2 hover:bg-accent"
                >
                  <SmallIcon item={item} className="[zoom:0.6875]" />
                  <span className="flex-1 truncate font-medium">{item.name}</span>
                  <ShowButton item={item} quiet />
                </li>
              ))}
            </ul>
            {failed && (
              <p role="alert" className="pt-1.5 text-[12px]">
                {failed}
              </p>
            )}
          </section>
        )}
        <div className="flex gap-1.5 pt-1">
          {category && others.length > 0 && <DeleteButton onClick={() => setDeleting(true)} />}
          <span className="flex-1" />
          <Button onClick={() => closeForm()}>Cancel</Button>
          <Button primary type="submit">
            {category ? 'Save' : 'Add'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

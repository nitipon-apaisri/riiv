import { useState } from 'react'
import type { Problem } from '@shared/api'
import type { Category } from '@shared/list'
import { useStore } from '../store'
import { Button, closeForm, Dialog, Field, Select, submit } from './Dialog'

/** Adds a category, or renames or deletes one. */
export function CategoryForm({ category }: { category?: Category }) {
  const others = useStore((s) => s.categories).filter((c) => c.id !== category?.id)
  const count = useStore((s) => s.items).filter((i) => i.category === category?.id).length
  const [label, setLabel] = useState(category?.label ?? '')
  const [moveTo, setMoveTo] = useState(others[0]?.id ?? '')
  const [problem, setProblem] = useState<Problem | null>(null)
  const [deleting, setDeleting] = useState(false)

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
            <Button primary type="submit">
              Delete
            </Button>
          </div>
        </form>
      </Dialog>
    )
  }

  return (
    <Dialog title={category ? `Edit ${category.label}` : 'Add category'}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit(window.api.saveCategory({ id: category?.id ?? null, label })).then(setProblem)
        }}
      >
        <Field label="Name" error={problem?.error}>
          {(control) => (
            <input
              {...control}
              data-focus
              maxLength={100}
              value={label}
              onChange={(event) => {
                setLabel(event.target.value)
                setProblem(null)
              }}
            />
          )}
        </Field>
        <div className="flex gap-1.5 pt-1">
          {category && others.length > 0 && (
            <Button onClick={() => setDeleting(true)}>Delete…</Button>
          )}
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

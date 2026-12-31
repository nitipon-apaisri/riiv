import { useState } from 'react'
import type { Problem } from '@shared/api'
import { useStore } from '../store'
import { CheckGroup } from './CheckGroup'
import { Button, closeForm, Dialog, submit } from './Dialog'
import { Icon } from './Icon'

/** Lets the user leave apps out, then choose where to save. */
export function ExportForm() {
  const { items, categories, hidden } = useStore()
  const [out, setOut] = useState(useStore.getState().leftOut)
  const [problem, setProblem] = useState<Problem | null>(null)
  // One that was left out before can be gone from the list by now.
  const leftOut = items.map((item) => item.id).filter((id) => out.includes(id))

  async function save(): Promise<void> {
    const request = window.api
      .exportList(leftOut)
      .catch(() => ({ error: 'Couldn’t save the file. Try another folder.' }))
    setProblem(
      await submit(
        request.then((result) =>
          result && 'name' in result ? { leftOut, notice: `Saved as ${result.name}` } : result
        )
      )
    )
  }

  return (
    <Dialog title="Choose what to export" describedBy="export-hint">
      <p id="export-hint" className="pb-3 text-muted-foreground">
        Apps you leave out won’t be on your list after an import. Your categories and settings are
        always included.
      </p>
      <div className="-mx-2 max-h-[55vh] overflow-y-auto">
        {categories.map(({ id, label }) => (
          <CheckGroup
            key={id}
            label={label}
            items={items.filter((item) => item.category === id)}
            out={out}
            onChange={(next) => {
              setOut(next)
              setProblem(null)
            }}
            note={(item) =>
              hidden.includes(item.id) && (
                <span className="flex-none rounded-md bg-secondary px-1.25 text-[11px] font-medium text-muted-foreground">
                  Hidden
                </span>
              )
            }
          />
        ))}
      </div>
      {problem && (
        <p role="alert" className="flex gap-1.5 pt-3 text-[12px] leading-4">
          <Icon name="error" className="text-ring" />
          {problem.error}
        </p>
      )}
      <div className="flex items-center gap-1.5 pt-4">
        <span role="status" className="flex-1 text-muted-foreground">
          {leftOut.length > 0 ? `${leftOut.length} left out` : 'Everything is included'}
        </span>
        <Button onClick={() => closeForm()}>Cancel</Button>
        <Button
          primary
          data-focus
          onClick={() => void save()}
          className="flex items-center gap-1.5"
        >
          <Icon name="export" />
          Export {items.length - leftOut.length}
        </Button>
      </div>
    </Dialog>
  )
}

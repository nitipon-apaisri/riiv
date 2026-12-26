import { useState } from 'react'
import type { Problem } from '@shared/api'
import { useStore } from '../store'
import { Button, closeForm, Dialog, submit } from './Dialog'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

/** Lets the user leave apps out, then choose where to save. */
export function ExportForm() {
  const { items, categories, hidden, statuses } = useStore()
  const [out, setOut] = useState(useStore.getState().leftOut)
  const [problem, setProblem] = useState<Problem | null>(null)
  // One that was left out before can be gone from the list by now.
  const leftOut = items.map((item) => item.id).filter((id) => out.includes(id))

  /** Ticks all of these, or none when they are all ticked. */
  function toggle(ids: string[]): void {
    const others = out.filter((id) => !ids.includes(id))
    setOut(ids.some((id) => out.includes(id)) ? others : [...others, ...ids])
    setProblem(null)
  }
  async function save(): Promise<void> {
    const request = window.api
      .exportList(leftOut)
      .catch(() => ({ error: "Couldn't save the file. Try another folder." }))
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
        {categories.map(({ id, label }) => {
          const all = items.filter((item) => item.category === id)
          const kept = all.filter((item) => !out.includes(item.id)).length
          if (all.length === 0) return null
          return (
            <div key={id} role="group" aria-label={label} className="pb-2.5">
              <label className="flex h-8 items-center gap-2.5 rounded-lg px-2 font-semibold hover:bg-accent">
                <input
                  type="checkbox"
                  ref={(box) => {
                    if (box) box.indeterminate = kept > 0 && kept < all.length
                  }}
                  checked={kept === all.length}
                  onChange={() => toggle(all.map((item) => item.id))}
                  className="size-3.75 accent-primary"
                />
                <span className="flex-1 truncate">{label}</span>
                <span className="text-[12px] font-normal text-muted-foreground tabular-nums">
                  {kept}/{all.length}
                </span>
              </label>
              {all.map((item) => {
                const path = statuses[item.id]?.path
                const isOut = out.includes(item.id)
                return (
                  <label
                    key={item.id}
                    className="flex h-8 items-center gap-2.5 rounded-lg pr-2 pl-8 hover:bg-accent"
                  >
                    <input
                      type="checkbox"
                      checked={!isOut}
                      onChange={() => toggle([item.id])}
                      className="size-3.75 flex-none accent-primary"
                    />
                    {/* The same box as in the list, at 18 px. */}
                    <span className="grid size-8 flex-none place-items-center [zoom:0.5625]">
                      <ItemIcon item={item} appPath={path?.endsWith('.app') ? path : undefined} />
                    </span>
                    <span className={`truncate ${isOut ? 'text-muted-foreground' : ''}`}>
                      {item.name}
                    </span>
                    {hidden.includes(item.id) && (
                      <span className="flex-none rounded-md bg-secondary px-1.25 text-[11px] font-medium text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
          )
        })}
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
        <Button primary data-focus onClick={() => void save()}>
          Export {items.length - leftOut.length}…
        </Button>
      </div>
    </Dialog>
  )
}

import { useEffect, useState } from 'react'
import type { Problem, Scan } from '@shared/api'
import { useStore } from '../store'
import { CheckGroup } from './CheckGroup'
import { Button, closeForm, Dialog, Field, Select, submit } from './Dialog'
import { Icon } from './Icon'

/** Shows what is on this Mac but not on the list, and adds what stays ticked. */
export function ScanForm() {
  const categories = useStore((s) => s.categories)
  const [scan, setScan] = useState<Scan | null>(null)
  const [out, setOut] = useState<string[]>([])
  const [category, setCategory] = useState(categories[0]!.id)
  const [problem, setProblem] = useState<Problem | null>(null)

  useEffect(() => {
    window.api
      .scan()
      .catch(() => ({ found: [], errors: ["Couldn't scan this Mac. Close this and try again."] }))
      .then(setScan)
  }, [])

  const found = (scan?.found ?? []).map((one, index) => ({ ...one, id: `found-${index}` }))
  const chosen = found.filter(({ id }) => !out.includes(id))
  const errors = [...(scan?.errors ?? []), ...(problem ? [problem.error] : [])]

  function change(next: string[]): void {
    setOut(next)
    setProblem(null)
  }
  function add(): void {
    const inputs = chosen.map(({ name, description, link, detect, category: own }) => ({
      id: null,
      name,
      description,
      link,
      detect,
      category: own ?? category
    }))
    void submit(window.api.addItems(inputs)).then(setProblem)
  }

  return (
    <Dialog title="Scan this Mac" describedBy="scan-hint">
      <p id="scan-hint" role="status" className="pb-3 text-muted-foreground">
        {!scan
          ? 'Looking for apps and tools…'
          : found.length > 0
            ? 'These are on your Mac but not on your list. Untick what you don’t want to add.'
            : errors.length > 0
              ? 'Nothing new was found.'
              : 'Everything found is already on your list.'}
      </p>
      {found.length > 0 && (
        <div className="-mx-2 max-h-[min(45vh,calc(100vh-18rem))] overflow-y-auto">
          <CheckGroup
            label="Apps"
            items={found.filter(({ kind }) => kind === 'app')}
            out={out}
            onChange={change}
          />
          <CheckGroup
            label="Command-line tools"
            items={found.filter(({ kind }) => kind === 'tool')}
            out={out}
            onChange={change}
          />
        </div>
      )}
      {found.some((one) => one.category === null) && (
        <div className="pt-3">
          <Field label="Category for those RIIV doesn’t know">
            {(control) => (
              <Select
                {...control}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {categories.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      )}
      {errors.map((error) => (
        <p key={error} role="alert" className="flex gap-1.5 pt-1 text-[12px] leading-4">
          <Icon name="error" className="text-ring" />
          {error}
        </p>
      ))}
      <div className="flex justify-end gap-1.5 pt-3">
        <Button data-focus onClick={() => closeForm()}>
          {scan && found.length === 0 ? 'Close' : 'Cancel'}
        </Button>
        {found.length > 0 && (
          <Button
            primary
            disabled={chosen.length === 0}
            onClick={add}
            className="disabled:opacity-50"
          >
            Add {chosen.length}
          </Button>
        )}
      </div>
    </Dialog>
  )
}

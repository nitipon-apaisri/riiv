import { useState } from 'react'
import type { Problem } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import { useStore } from '../store'
import { Button, closeForm, DeleteButton, Dialog, Field, Select, submit } from './Dialog'

type Props = { item?: Item; focus?: 'link'; initialProblem?: Problem }

/** Adds an app or tool, or changes one. */
export function ItemForm({ item, focus, initialProblem }: Props) {
  const categories = useStore((s) => s.categories)
  const links = useStore((s) => s.links)
  const [values, setValues] = useState({
    name: item?.name ?? '',
    description: item?.description ?? '',
    category: item?.category ?? categories[0]!.id,
    link: item ? linkOf(item, links) : ''
  })
  const [kind, setKind] = useState<'app' | 'tool'>('app')
  const [app, setApp] = useState<{ name: string; detect: Item['detect'] } | null>(null)
  const [command, setCommand] = useState('')
  const [problem, setProblem] = useState(initialProblem ?? null)
  const [deleting, setDeleting] = useState(false)

  const errorOf = (field: string) => (problem?.field === field ? problem.error : undefined)
  function change(next: Partial<typeof values>): void {
    setValues({ ...values, ...next })
    setProblem(null)
  }

  async function choose(): Promise<void> {
    const chosen = await window.api
      .pickApp()
      .catch(() => ({ error: "Couldn't read this app", field: 'detect' }))
    if (!chosen) return
    if ('error' in chosen) return setProblem(chosen)
    setApp(chosen)
    // Keeps a name the user typed.
    change(!values.name || values.name === app?.name ? { name: chosen.name } : {})
  }

  function save(): void {
    if (!item && kind === 'app' && !app) {
      return setProblem({ error: 'Choose an app', field: 'detect' })
    }
    const detect = kind === 'app' ? app?.detect : { binaries: [command.trim()] }
    const input = { id: item?.id ?? null, ...values, ...(!item && { detect }) }
    void submit(window.api.saveItem(input)).then(setProblem)
  }

  const formProblem = problem && !problem.field && (
    <p role="alert" className="pb-3 text-[12px]">
      {problem.error}
    </p>
  )

  if (item && deleting) {
    return (
      <Dialog title={`Delete ${item.name} from your list?`} itemId={item.id}>
        <p className="pb-4 text-muted-foreground">
          It only leaves this list. If it’s installed, it stays on your Mac.
          {/* Added items have no link of their own, see edits.ts. */}
          {item.url
            ? ' You can bring it back in Settings.'
            : ' You added it yourself, so its name, description and link are gone for good.'}
        </p>
        {formProblem}
        <div className="flex justify-end gap-1.5">
          <Button autoFocus onClick={() => closeForm()}>
            Cancel
          </Button>
          <Button
            danger
            onClick={() => void submit(window.api.deleteItem(item.id)).then(setProblem)}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog title={item ? `Edit ${item.name}` : 'Add an app or tool'} itemId={item?.id}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        {!item && (
          <>
            <div role="group" aria-label="Kind" className="flex gap-4 pb-3">
              {(['app', 'tool'] as const).map((value) => (
                <label
                  key={value}
                  className="-mx-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-0.5"
                >
                  <input
                    type="radio"
                    name="kind"
                    checked={kind === value}
                    onChange={() => {
                      setKind(value)
                      setProblem(null)
                    }}
                    className="accent-primary"
                  />
                  {value === 'app' ? 'App' : 'Command-line tool'}
                </label>
              ))}
            </div>
            {kind === 'app' ? (
              <Field label="App" error={errorOf('detect')}>
                {({ id, className, 'aria-describedby': describedBy }) => (
                  <button
                    id={id}
                    type="button"
                    data-focus
                    aria-label={`App: ${app?.name ?? 'Choose from Applications…'}`}
                    aria-describedby={describedBy}
                    onClick={() => void choose()}
                    className={`${className} truncate text-left`}
                  >
                    {app?.name ?? 'Choose from Applications…'}
                  </button>
                )}
              </Field>
            ) : (
              <Field label="Command" error={errorOf('detect')}>
                {(control) => (
                  <input
                    {...control}
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="rg"
                    value={command}
                    onChange={(event) => {
                      setCommand(event.target.value)
                      setProblem(null)
                    }}
                  />
                )}
              </Field>
            )}
          </>
        )}
        <Field label="Name" error={errorOf('name')}>
          {(control) => (
            <input
              {...control}
              data-focus={item && !focus ? true : undefined}
              maxLength={100}
              value={values.name}
              onChange={(event) => change({ name: event.target.value })}
            />
          )}
        </Field>
        <Field label="Description" error={errorOf('description')}>
          {(control) => (
            <input
              {...control}
              maxLength={200}
              value={values.description}
              onChange={(event) => change({ description: event.target.value })}
            />
          )}
        </Field>
        <Field label="Category">
          {(control) => (
            <Select
              {...control}
              value={values.category}
              onChange={(event) => change({ category: event.target.value })}
            >
              {categories.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Link" error={errorOf('link')}>
          {(control) => (
            <input
              {...control}
              type="url"
              data-focus={focus ? true : undefined}
              maxLength={2000}
              placeholder="https://"
              value={values.link}
              onChange={(event) => change({ link: event.target.value })}
            />
          )}
        </Field>
        {item?.url && item.id in links && values.link !== item.url && (
          <button
            type="button"
            onClick={() => change({ link: item.url })}
            className="-mt-1 mb-3 rounded-sm text-[12px] leading-4 text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Use official link
          </button>
        )}
        {formProblem}
        <div className="flex gap-1.5 pt-1">
          {item && <DeleteButton onClick={() => setDeleting(true)} />}
          <span className="flex-1" />
          <Button onClick={() => closeForm()}>Cancel</Button>
          <Button primary type="submit">
            {item ? 'Save' : 'Add'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

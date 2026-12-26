import { useEffect, useId, useState } from 'react'
import type { Item } from '@shared/catalog.schema'
import { useStore } from '../store'

type Props = { item: Item; link: string; initialError?: string }

export function LinkEditor({ item, link, initialError = '' }: Props) {
  const [draft, setDraft] = useState(link)
  const [error, setError] = useState(initialError)
  const errorId = useId()
  const changed = useStore((s) => item.id in s.links)
  const close = () => useStore.setState({ editing: null })

  // A search or a new status can hide this row. Left open, it would come back later and take the
  // keyboard away from the search field.
  useEffect(
    () => () => {
      if (useStore.getState().editing?.id === item.id) close()
    },
    [item.id]
  )

  async function save(text: string | null): Promise<void> {
    const result = await window.api
      .saveLink(item.id, text)
      .catch(() => ({ error: "Couldn't save the link. Try again." }))
    if ('error' in result) setError(result.error)
    else useStore.setState({ links: result.links, editing: null })
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save(draft)
      }}
      onKeyDown={(event) => event.key === 'Escape' && close()}
      className="flex min-w-0 flex-1 flex-col gap-1.25 py-2 pr-1"
    >
      <span className="flex items-center gap-1.5">
        <input
          type="url"
          maxLength={2000}
          autoFocus
          aria-label={`Link for ${item.name}`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          placeholder="https://"
          value={draft}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setDraft(event.target.value)
            setError('')
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-ring bg-accent px-2.5 placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          className="h-8 rounded-lg bg-primary px-3.5 font-semibold text-primary-foreground"
        >
          Save
        </button>
        <button
          type="button"
          onClick={close}
          className="h-8 rounded-lg px-2.5 font-medium hover:bg-secondary"
        >
          Cancel
        </button>
      </span>
      {error && (
        <span id={errorId} role="alert" className="text-[12px] leading-4">
          {error}
        </span>
      )}
      {changed && item.url && (
        <button
          type="button"
          onClick={() => void save(null)}
          className="self-start rounded-sm text-[12px] leading-4 text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Use official link
        </button>
      )}
    </form>
  )
}

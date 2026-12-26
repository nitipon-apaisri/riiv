import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import type { Problem } from '@shared/api'
import { glide } from '../glide'
import { useStore, type State } from '../store'
import { Icon } from './Icon'

/** Closes the form, and shows the saved list if there is one. */
export function closeForm(saved: Partial<State> = {}): void {
  // The browser puts the keyboard back where it was, but only on a real close.
  document.querySelector('dialog')?.close()
  glide(() => useStore.setState({ ...saved, form: null, problem: null }))
}

/** Closes the form when the change is saved, or gives back what is wrong. */
export async function submit(
  /** Null when the user cancelled, which leaves the form open. */
  request: Promise<Partial<State> | Problem | null>
): Promise<Problem | null> {
  const result = await request.catch(() => ({ error: "Couldn't save this. Try again." }))
  if (!result) return null
  if ('error' in result) return result
  closeForm(result)
  return null
}

/** Shows the open form. The browser keeps the keyboard inside and puts it back afterwards. */
export function Dialog({
  title,
  note,
  itemId,
  describedBy,
  children
}: {
  title: string
  /** Small, at the right of the title. */
  note?: string
  itemId?: string
  describedBy?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    ref.current?.showModal()
    ref.current?.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => {
      // What opened the form is gone when an app was moved, which makes a new row, or deleted.
      if (document.activeElement !== document.body) return
      const pencil = document.getElementById(`edit-${itemId}`)
      ;(pencil ?? document.querySelector('main'))?.focus()
    }
  }, [itemId])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      // For Escape. After closeForm the event comes late, when another form can be open.
      onClose={(event) => event.currentTarget.isConnected && closeForm()}
      className="m-auto motion-safe:animate-appear w-105 rounded-xl bg-popover p-5 text-foreground shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-baseline gap-2 pb-4">
        <h2 id={titleId} className="flex-1 text-[15px] font-semibold wrap-anywhere">
          {title}
        </h2>
        {note && <span className="text-[12px] text-muted-foreground tabular-nums">{note}</span>}
      </div>
      {children}
    </dialog>
  )
}

export function Button({
  primary = false,
  danger = false,
  className = '',
  ...props
}: { primary?: boolean; danger?: boolean } & ComponentProps<'button'>) {
  const main = 'px-3.5 font-semibold focus-visible:brightness-115'
  const look = danger
    ? `${main} bg-destructive text-destructive-foreground`
    : primary
      ? `${main} bg-primary text-primary-foreground`
      : 'px-2.5 font-medium hover:bg-secondary'
  return <button type="button" className={`h-8 rounded-lg ${look} ${className}`} {...props} />
}

/** Opens the step that asks. */
export function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Delete…"
      title="Delete…"
      onClick={onClick}
      className="-ml-2 grid size-8 place-items-center rounded-lg text-destructive hover:bg-destructive/15 focus-visible:text-destructive!"
    >
      <Icon name="trash" />
    </button>
  )
}

/** A label, its control and what is wrong with it. */
export function Field({
  label,
  hideLabel = false,
  error,
  children
}: {
  label: string
  /** For a form with one field. Screen readers still get the label. */
  hideLabel?: boolean
  error?: string
  children: (control: ComponentProps<'input'> & ComponentProps<'select'>) => ReactNode
}) {
  const id = useId()
  return (
    <div className="relative flex flex-col gap-1 pb-3">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-[12px] text-muted-foreground'}>
        {label}
      </label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': error ? `${id}-error` : undefined,
        className:
          'h-8 w-full min-w-0 rounded-lg bg-accent px-2.5 placeholder:text-muted-foreground'
      })}
      {error && (
        <span id={`${id}-error`} role="alert" className="flex gap-1.5 pt-0.5 text-[12px] leading-4">
          <Icon name="error" className="text-ring" />
          {error}
        </span>
      )}
    </div>
  )
}

export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return (
    <span className="relative flex items-center">
      <select className={`appearance-none pr-8 ${className}`} {...props} />
      <Icon name="chevron" className="pointer-events-none absolute right-2.5" />
    </span>
  )
}

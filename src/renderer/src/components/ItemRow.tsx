import { useState, type ComponentProps, type MouseEvent } from 'react'
import type { Problem } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import { glide } from '../glide'
import { SOURCES, STATES } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

const LINE =
  'relative after:absolute after:inset-x-2.5 after:h-0.5 after:rounded-full after:bg-ring'
/** A line where a dragged row or category would go. */
export const MARKS = { above: `${LINE} after:-top-px`, below: `${LINE} after:-bottom-px` }

/** Our own type, so text or files from elsewhere can't be dropped on a category. */
export const DRAG_TYPE = 'application/x-mac-in-time-item'

/** At the top right of the logo. A missing app has none. */
function Mark({ state, isNew }: { state: 'installed' | 'error' | 'checking'; isNew: boolean }) {
  const look = {
    // The fade is for a change, not for a row that comes back from a search.
    installed: `-top-px -right-px size-2.5 bg-ring ${isNew ? 'motion-safe:animate-fade' : ''}`,
    error: '-top-0.75 -right-0.75 size-3.5 bg-muted-foreground text-background',
    checking: '-top-0.75 -right-0.75 size-3.5 text-ring'
  }[state]
  return (
    <span title={STATES[state]} className={`absolute grid place-items-center rounded-full ${look}`}>
      {state === 'error' && <Icon name="alert" strokeWidth={2.8} className="size-2.5" />}
      {state === 'checking' && (
        <Icon name="checking" strokeWidth={2.4} className="size-3.25 motion-safe:animate-spin" />
      )}
      <span className="sr-only">{STATES[state]}</span>
    </span>
  )
}
/** Cuts room for the mark out of the logo, so no logo color touches it, on any background. */
const CUT = {
  installed: '[mask:radial-gradient(circle_at_28px_4px,transparent_7px,black_7.5px)]',
  error: '[mask:radial-gradient(circle_at_28px_4px,transparent_9px,black_9.5px)]',
  checking: '[mask:radial-gradient(circle_at_28px_4px,transparent_9px,black_9.5px)]',
  missing: ''
}

const BADGE =
  'relative h-4.5 flex-none items-center rounded-md bg-secondary px-1.25 text-[11px] font-medium text-muted-foreground'
/** Less strong until the row is used. Increase Contrast shows a word instead. */
const FADED =
  'opacity-60 group-focus-within:opacity-100 group-hover:opacity-100 contrast-more:opacity-100'

const ICON_BUTTON =
  'grid size-7 flex-none place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground'

function RowButton({
  label,
  ...props
}: { label: string; 'data-hide'?: boolean } & ComponentProps<'button'>) {
  return <button type="button" aria-label={label} className={ICON_BUTTON} {...props} />
}

type Props = {
  item: Item
  /** Where a line shows that a dragged row would go. */
  mark?: 'above' | 'below'
  /** One place up or down. Missing while the list is sorted. */
  onMove?: (step: -1 | 1) => void
  /** In the Hidden section, where a row can only be shown again. */
  hidden?: boolean
}

/** Moves a row out of view, or back into it. */
async function hide(event: MouseEvent<HTMLElement>, item: Item, hidden: boolean): Promise<void> {
  const row = event.currentTarget.closest('li')!
  const next = row.nextElementSibling ?? row.previousElementSibling
  // A press of Return or Space has no click count.
  const byKeyboard = event.detail === 0
  try {
    const saved = await window.api.hideItem(item.id, hidden)
    const moved = `${item.name} is ${hidden ? 'hidden' : 'shown again'}`
    glide(() => useStore.setState({ ...saved, moved, problem: null }))
    // The row took the keyboard with it, so the next one gets it.
    if (byKeyboard) {
      const button = next?.querySelector<HTMLElement>('[data-hide]')
      const field = document.querySelector<HTMLElement>('dialog [data-focus]')
      ;(button ?? field ?? document.querySelector('main'))?.focus()
    }
  } catch {
    useStore.setState({
      problem: `Couldn't ${hidden ? 'hide' : 'show'} this app. Try again.`
    })
  }
}

/** For an item in a list of hidden ones. With `quiet` it is only an icon. */
export function ShowButton({ item, quiet = false }: { item: Item; quiet?: boolean }) {
  return (
    <button
      type="button"
      data-hide
      aria-label={`Show ${item.name}`}
      title={quiet ? 'Show' : undefined}
      onClick={(event) => void hide(event, item, false)}
      className={
        quiet ? ICON_BUTTON : 'h-7 flex-none rounded-[7px] bg-secondary px-2.5 font-medium'
      }
    >
      {quiet ? <Icon name="show" /> : 'Show'}
    </button>
  )
}

export function ItemRow({ item, mark, onMove, hidden = false }: Props) {
  const status = useStore((s) => s.statuses[item.id])
  const link = useStore((s) => linkOf(item, s.links))
  const { badges, marks } = useStore((s) => s.look)
  const state = status?.state ?? 'checking'
  const [first] = useState(state)
  const appPath = status?.path?.endsWith('.app') ? status.path : undefined
  const edit = (form: { focus?: 'link'; problem?: Problem } = {}) =>
    useStore.setState({ form: { kind: 'item', id: item.id, ...form } })

  async function open(): Promise<void> {
    const error = await window.api.openLink(item.id).catch(() => "Couldn't open this link")
    if (error) edit({ focus: 'link', problem: { error, field: 'link' } })
  }

  return (
    <li
      data-glide={item.id}
      draggable={!hidden}
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, item.id)
        event.dataTransfer.effectAllowed = 'move'
        useStore.setState({ problem: null })
      }}
      onKeyDown={(event) => {
        if (!onMove || !event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown'))
          return
        event.preventDefault()
        onMove(event.key === 'ArrowUp' ? -1 : 1)
      }}
      title={state === 'missing' ? STATES.missing : undefined}
      className={`${mark ? MARKS[mark] : ''} group flex min-h-12 break-inside-avoid items-center gap-3 rounded-[9px] pr-1.5 pl-2 hover:bg-accent`}
    >
      <span className={`relative flex-none ${state === 'missing' ? FADED : ''}`}>
        <span className={`grid size-8 place-items-center ${marks ? CUT[state] : ''}`}>
          <ItemIcon item={item} appPath={appPath} />
        </span>
        {state !== 'missing' &&
          (marks ? (
            <Mark state={state} isNew={first !== 'installed'} />
          ) : (
            <span className="sr-only">{STATES[state]}</span>
          ))}
      </span>
      <span className={`flex min-w-0 flex-1 flex-col ${state === 'missing' ? FADED : ''}`}>
        <span className="flex items-center gap-1.75">
          <span className="truncate font-medium">{item.name}</span>
          {status?.source && !badges && (
            <span className="relative">
              <span className="sr-only">{SOURCES[status.source]}</span>
            </span>
          )}
          {status?.source && badges && (
            <span title={SOURCES[status.source]} className={`flex ${BADGE}`}>
              <Icon
                name={status.source}
                strokeWidth={1.7}
                className={`size-3 ${status.source === 'system' ? 'fill-current stroke-0' : ''}`}
              />
              <span className="sr-only">{SOURCES[status.source]}</span>
            </span>
          )}
          {state === 'missing' && (
            <>
              <span className="relative contrast-more:hidden">
                <span className="sr-only">{STATES.missing}</span>
              </span>
              <span className={`hidden contrast-more:flex ${BADGE}`}>Missing</span>
            </>
          )}
        </span>
        <span className="truncate text-[12px] leading-4 text-muted-foreground">
          {status?.error ?? item.description}
        </span>
      </span>
      {hidden ? (
        <ShowButton item={item} />
      ) : (
        <span className="flex flex-none opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
          <RowButton
            data-hide
            label={`Hide ${item.name}`}
            title="Hide"
            onClick={(event) => void hide(event, item, true)}
          >
            <Icon name="hide" />
          </RowButton>
          <RowButton
            id={`edit-${item.id}`}
            label={`Edit ${item.name}`}
            title={onMove ? 'Edit (⌥↑ and ⌥↓ move it)' : 'Edit'}
            aria-keyshortcuts={onMove && 'Alt+ArrowUp Alt+ArrowDown'}
            onClick={() => edit()}
          >
            <Icon name="pencil" />
          </RowButton>
          {link ? (
            <RowButton
              label={`Open the site for ${item.name}`}
              title={link}
              onClick={() => void open()}
            >
              <Icon name="open" />
            </RowButton>
          ) : (
            <RowButton
              label={`Add a link for ${item.name}`}
              title="Add link"
              onClick={() => edit({ focus: 'link' })}
            >
              <Icon name="plus" />
            </RowButton>
          )}
        </span>
      )}
    </li>
  )
}

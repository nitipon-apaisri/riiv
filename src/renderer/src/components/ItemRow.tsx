import { useState, type ComponentProps } from 'react'
import type { Problem } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import { statusLabel } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

const LINE =
  'relative after:absolute after:inset-x-2.5 after:h-0.5 after:rounded-full after:bg-ring'
const MARKS = { above: `${LINE} after:-top-px`, below: `${LINE} after:-bottom-px` }

/** Our own type, so text or files from elsewhere can't be dropped on a category. */
export const DRAG_TYPE = 'application/x-mac-in-time-item'

function RowButton({
  label,
  className = '',
  ...props
}: { label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`grid size-7 flex-none place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground ${className}`}
      {...props}
    />
  )
}

type Props = {
  item: Item
  /** Where a line shows that a dragged row would go. */
  mark?: 'above' | 'below'
  /** One place up or down. */
  onMove: (step: -1 | 1) => void
}

export function ItemRow({ item, mark, onMove }: Props) {
  const status = useStore((s) => s.statuses[item.id])
  const link = useStore((s) => linkOf(item, s.links))
  const state = status?.state ?? 'checking'
  // The check mark draws itself for a change, not for a row that comes back from a search.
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
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, item.id)
        event.dataTransfer.effectAllowed = 'move'
        useStore.setState({ problem: null })
      }}
      onKeyDown={(event) => {
        if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
        event.preventDefault()
        onMove(event.key === 'ArrowUp' ? -1 : 1)
      }}
      className={`${mark ? MARKS[mark] : ''} group flex min-h-12 items-center gap-3.5 rounded-[9px] pr-1.5 pl-2.5 hover:bg-accent`}
    >
      <ItemIcon item={item} appPath={appPath} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">
          {item.name}
          {status?.version && (
            <span className="ml-2 text-[12px] font-normal text-muted-foreground">
              {status.version}
            </span>
          )}
        </span>
        <span className="truncate text-[12px] leading-4 text-muted-foreground">
          {status?.error ?? item.description}
        </span>
      </span>
      <span className="flex flex-none items-center gap-2 text-[12px] text-muted-foreground">
        <RowButton
          id={`edit-${item.id}`}
          label={`Edit ${item.name}`}
          title="Edit (⌥↑ and ⌥↓ move it)"
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
          onClick={() => edit()}
          className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        >
          <Icon name="pencil" />
        </RowButton>
        {statusLabel(status)}
        <Icon
          name={state}
          strokeWidth={1.7}
          className={
            state === 'installed'
              ? `text-ring ${first === 'installed' ? '' : 'motion-safe:animate-draw'}`
              : state === 'checking'
                ? 'text-ring motion-safe:animate-spin'
                : ''
          }
        />
      </span>
      {link ? (
        <RowButton
          label={`Open the site for ${item.name}`}
          title={link}
          onClick={() => void open()}
          className="-ml-2"
        >
          <Icon name="open" />
        </RowButton>
      ) : (
        <RowButton
          label={`Add a link for ${item.name}`}
          title="Add link"
          onClick={() => edit({ focus: 'link' })}
          className="-ml-2"
        >
          <Icon name="plus" />
        </RowButton>
      )}
    </li>
  )
}

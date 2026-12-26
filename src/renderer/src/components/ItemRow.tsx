import type { ComponentProps } from 'react'
import type { Problem } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import { statusLabel } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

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

export function ItemRow({ item }: { item: Item }) {
  const status = useStore((s) => s.statuses[item.id])
  const link = useStore((s) => linkOf(item, s.links))
  const state = status?.state ?? 'checking'
  const appPath = status?.path?.endsWith('.app') ? status.path : undefined
  const edit = (form: { focus?: 'link'; problem?: Problem } = {}) =>
    useStore.setState({ form: { kind: 'item', id: item.id, ...form } })

  async function open(): Promise<void> {
    const error = await window.api.openLink(item.id).catch(() => "Couldn't open this link")
    if (error) edit({ focus: 'link', problem: { error, field: 'link' } })
  }

  return (
    <li
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, item.id)
        event.dataTransfer.effectAllowed = 'move'
        useStore.setState({ problem: null })
      }}
      className="group flex min-h-12 items-center gap-3.5 rounded-[9px] pr-1.5 pl-2.5 hover:bg-accent"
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
          title="Edit"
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
              ? 'text-ring'
              : state === 'checking'
                ? 'animate-spin text-ring motion-reduce:animate-none'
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

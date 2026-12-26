import { useEffect, useRef, type ComponentProps } from 'react'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import { statusLabel } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'
import { LinkEditor } from './LinkEditor'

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
  const editing = useStore((s) => (s.editing?.id === item.id ? s.editing : null))
  const editButton = useRef<HTMLButtonElement>(null)

  // Closing the editor puts the keyboard back where it was opened, unless another one opened.
  const wasEditing = useRef(false)
  useEffect(() => {
    if (wasEditing.current && !editing && !useStore.getState().editing) editButton.current?.focus()
    wasEditing.current = !!editing
  }, [editing])

  const state = status?.state ?? 'checking'
  const appPath = status?.path?.endsWith('.app') ? status.path : undefined
  const edit = (error?: string) => useStore.setState({ editing: { id: item.id, error } })

  async function open(): Promise<void> {
    const error = await window.api.openLink(item.id).catch(() => "Couldn't open this link")
    if (error) edit(error)
  }

  return (
    <li className="group flex min-h-12 items-center gap-3.5 rounded-[9px] pr-1.5 pl-2.5 hover:bg-accent">
      <ItemIcon item={item} appPath={appPath} />
      {editing ? (
        <LinkEditor item={item} link={link} initialError={editing.error} />
      ) : (
        <>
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
            {link && (
              <RowButton
                ref={editButton}
                label={`Edit link for ${item.name}`}
                title="Edit link"
                onClick={() => edit()}
                className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
              >
                <Icon name="pencil" />
              </RowButton>
            )}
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
              ref={editButton}
              label={`Add a link for ${item.name}`}
              title="Add link"
              onClick={() => edit()}
              className="-ml-2"
            >
              <Icon name="plus" />
            </RowButton>
          )}
        </>
      )}
    </li>
  )
}

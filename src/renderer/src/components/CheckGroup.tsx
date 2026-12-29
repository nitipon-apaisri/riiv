import type { ReactNode } from 'react'
import type { Item } from '@shared/catalog.schema'
import { SmallIcon } from './ItemIcon'

type Entry = Pick<Item, 'id' | 'name'>

/** Apps to tick, under a box that ticks them all. */
export function CheckGroup<T extends Entry>({
  label,
  items,
  out,
  onChange,
  note
}: {
  label: string
  items: T[]
  /** IDs that are not ticked, also those of other groups. */
  out: string[]
  onChange: (out: string[]) => void
  /** After the name. */
  note?: (item: T) => ReactNode
}) {
  const kept = items.filter((item) => !out.includes(item.id)).length
  if (items.length === 0) return null

  /** Ticks all of these, or none when they are all ticked. */
  function toggle(ids: string[]): void {
    const others = out.filter((id) => !ids.includes(id))
    onChange(ids.some((id) => out.includes(id)) ? others : [...others, ...ids])
  }

  return (
    <div role="group" aria-label={label} className="pb-2.5">
      <label className="flex h-8 items-center gap-2.5 rounded-lg px-2 font-semibold hover:bg-accent">
        <input
          type="checkbox"
          ref={(box) => {
            if (box) box.indeterminate = kept > 0 && kept < items.length
          }}
          checked={kept === items.length}
          onChange={() => toggle(items.map((item) => item.id))}
          className="size-3.75 accent-primary"
        />
        <span className="flex-1 truncate">{label}</span>
        <span className="text-[12px] font-normal text-muted-foreground tabular-nums">
          {kept}/{items.length}
        </span>
      </label>
      {items.map((item) => {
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
            <SmallIcon item={item} />
            <span className={`truncate ${isOut ? 'text-muted-foreground' : ''}`}>{item.name}</span>
            {note?.(item)}
          </label>
        )
      })}
    </div>
  )
}

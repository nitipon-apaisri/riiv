import { useState, type DragEvent } from 'react'
import { glide } from '../glide'
import type { Group as GroupData } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { DRAG_TYPE, ItemRow } from './ItemRow'

/** Puts a row before another one of the category, or last when `before` is null. */
async function move(id: string, group: GroupData, before: string | null): Promise<void> {
  const place = group.items.findIndex((item) => item.id === id)
  // Dropped where it already is.
  if (place >= 0 && (before === id || before === (group.items[place + 1]?.id ?? null))) return
  try {
    const saved = await window.api.moveItem(id, group.id, before)
    const focused = document.activeElement as HTMLElement | null
    const row = saved.items.filter((item) => item.category === group.id)
    const now = row.findIndex((item) => item.id === id)
    const moved = `${row[now]!.name} is now ${now + 1} of ${row.length} in ${group.label}`
    glide(() => useStore.setState({ ...saved, moved, problem: null }))
    // Moving a row in the page can take the keyboard off it.
    if (document.activeElement !== focused) focused?.focus()
  } catch {
    useStore.setState({ problem: "Couldn't move this app. Try again." })
  }
}

/** The row that a drop at this point goes before. Null is the end of the category. */
function placeAt(event: DragEvent, group: GroupData): string | null {
  const target = event.target as Element
  const row = target.closest('li')
  if (row) {
    const { top, height } = row.getBoundingClientRect()
    const next = event.clientY < top + height / 2 ? row : row.nextElementSibling
    return (next as HTMLElement | null)?.dataset['glide'] ?? null
  }
  return target.closest('header') ? (group.items[0]?.id ?? null) : null
}

/** One category and its rows. A row can be dropped anywhere on it, and moved with Option and arrows. */
export function Group({ group }: { group: GroupData }) {
  // Where a drop would go, undefined while nothing is over it.
  const [over, setOver] = useState<string | null>()
  return (
    <section
      aria-label={group.label}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(DRAG_TYPE)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setOver(placeAt(event, group))
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(undefined)
        const id = event.dataTransfer.getData(DRAG_TYPE)
        if (id) void move(id, group, placeAt(event, group))
      }}
      className={`group/category mb-1 break-inside-avoid rounded-[9px] pt-2 pb-2 ${
        over === undefined ? '' : 'bg-secondary'
      }`}
    >
      <header data-glide={`category-${group.id}`} className="flex items-center gap-3 px-2.5 pb-2">
        <h2 className="truncate font-semibold">{group.label}</h2>
        <button
          type="button"
          aria-label={`Edit the category ${group.label}`}
          title="Edit category"
          onClick={() => useStore.setState({ form: { kind: 'category', id: group.id } })}
          className="-mx-3 -my-0.75 grid size-6 flex-none place-items-center rounded-[7px] text-muted-foreground opacity-0 group-hover/category:opacity-100 hover:bg-secondary hover:text-foreground focus-visible:opacity-100"
        >
          <Icon name="pencil" />
        </button>
        <progress
          aria-label={`${group.label} installed`}
          value={group.installed}
          max={group.total || 1}
          className="h-0.75 min-w-16 flex-1"
        />
        <span className="text-[12px] text-muted-foreground tabular-nums">
          {group.installed}/{group.total}
        </span>
      </header>
      {group.items.length > 0 ? (
        <ul>
          {group.items.map((item, index) => (
            <ItemRow
              key={item.id}
              item={item}
              mark={
                over === item.id
                  ? 'above'
                  : over === null && index === group.items.length - 1
                    ? 'below'
                    : undefined
              }
              onMove={(step) => {
                // Before the one above, or before the one after the next.
                const place = index + step
                if (place < 0 || place >= group.items.length) return
                const before = group.items[step < 0 ? place : place + 1]?.id ?? null
                void move(item.id, group, before)
              }}
            />
          ))}
        </ul>
      ) : (
        <p
          data-glide={`empty-${group.id}`}
          className="px-2.5 py-2 text-[12px] text-muted-foreground"
        >
          Empty. Drag an app here.
        </p>
      )}
    </section>
  )
}

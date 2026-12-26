import { useState, type DragEvent } from 'react'
import type { ListState } from '@shared/api'
import { glide } from '../glide'
import { inView, type Group as GroupData } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { DRAG_TYPE, ItemRow, MARKS } from './ItemRow'

const CATEGORY_TYPE = 'application/x-mac-in-time-category'

/** Shows a saved move, and keeps the keyboard where it was. */
function show(saved: ListState, moved: string): void {
  const focused = document.activeElement as HTMLElement | null
  glide(() => useStore.setState({ ...saved, moved, problem: null }))
  // Moving a row in the page can take the keyboard off it.
  if (document.activeElement !== focused) focused?.focus()
}

/** Puts a row before another one of the category, or last when `before` is null. */
async function move(id: string, group: GroupData, before: string | null): Promise<void> {
  const isSorted = useStore.getState().look.sort !== 'mine'
  const place = group.items.findIndex((item) => item.id === id)
  // Dropped where it already is.
  if (
    place >= 0 &&
    (isSorted || before === id || before === (group.items[place + 1]?.id ?? null))
  ) {
    return
  }
  try {
    const saved = await window.api.moveItem(id, group.id, before)
    const row = inView(saved).filter((item) => item.category === group.id)
    const now = row.findIndex((item) => item.id === id)
    const where = isSorted ? 'in' : `${now + 1} of ${row.length} in`
    show(saved, `${row[now]!.name} is now ${where} ${group.label}`)
  } catch {
    useStore.setState({ problem: "Couldn't move this app. Try again." })
  }
}

/** Puts a category before another one, or last when `before` is null. */
async function moveCategory(id: string, before: string | null): Promise<void> {
  try {
    const saved = await window.api.moveCategory(id, before)
    const now = saved.categories.findIndex((category) => category.id === id)
    const { label } = saved.categories[now]!
    show(saved, `${label} is now ${now + 1} of ${saved.categories.length} categories`)
  } catch {
    useStore.setState({ problem: "Couldn't move this category. Try again." })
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

/** In the upper half of a category, a dragged one goes above it. */
function sideAt(event: DragEvent): 'above' | 'below' {
  const { top, height } = event.currentTarget.getBoundingClientRect()
  return event.clientY < top + height / 2 ? 'above' : 'below'
}

type Props = {
  /** All that are shown, and which one this is. */
  groups: GroupData[]
  index: number
}

/**
 * One category and its rows. A row can be dropped anywhere on it, and moved with Option and arrows.
 * So can a whole category, by its heading.
 */
export function Group({ groups, index }: Props) {
  const group = groups[index]!
  const isSorted = useStore((s) => s.look.sort !== 'mine')
  // Where a drop would go, undefined while nothing is over it.
  const [over, setOver] = useState<string | null>()
  const [side, setSide] = useState<'above' | 'below'>()
  const next = groups[index + 1]?.id ?? null
  function clear(): void {
    setOver(undefined)
    setSide(undefined)
  }
  return (
    <section
      aria-label={group.label}
      onDragOver={(event) => {
        const { types } = event.dataTransfer
        if (types.includes(CATEGORY_TYPE)) setSide(sideAt(event))
        else if (types.includes(DRAG_TYPE)) setOver(isSorted ? null : placeAt(event, group))
        else return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clear()
      }}
      onDrop={(event) => {
        event.preventDefault()
        clear()
        const category = event.dataTransfer.getData(CATEGORY_TYPE)
        const id = event.dataTransfer.getData(DRAG_TYPE)
        if (category) {
          const before = sideAt(event) === 'above' ? group.id : next
          // Dropped where it already is.
          const after = groups[groups.findIndex((g) => g.id === category) + 1]?.id ?? null
          if (before !== category && before !== after) void moveCategory(category, before)
        } else if (id) void move(id, group, isSorted ? null : placeAt(event, group))
      }}
      className={`group/category mb-1 break-inside-avoid rounded-[9px] pt-2 pb-2 ${
        over === undefined ? '' : 'bg-secondary'
      } ${side ? MARKS[side] : ''}`}
    >
      <header
        data-glide={`category-${group.id}`}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(CATEGORY_TYPE, group.id)
          event.dataTransfer.effectAllowed = 'move'
          useStore.setState({ problem: null })
        }}
        onKeyDown={(event) => {
          if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
          event.preventDefault()
          const step = event.key === 'ArrowUp' ? -1 : 1
          if (!groups[index + step]) return
          // Before the one above, or before the one after the next.
          void moveCategory(group.id, groups[step < 0 ? index - 1 : index + 2]?.id ?? null)
        }}
        className="flex items-center gap-3 px-2.5 pb-2"
      >
        <h2 className="truncate font-semibold">{group.label}</h2>
        <button
          type="button"
          aria-label={`Edit the category ${group.label}`}
          title="Edit category (⌥↑ and ⌥↓ move it)"
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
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
          {group.items.map((item, place) => (
            <ItemRow
              key={item.id}
              item={item}
              mark={
                over === item.id
                  ? 'above'
                  : over === null && !isSorted && place === group.items.length - 1
                    ? 'below'
                    : undefined
              }
              onMove={
                isSorted
                  ? undefined
                  : (step) => {
                      if (!group.items[place + step]) return
                      // Before the one above, or before the one after the next.
                      const before = group.items[step < 0 ? place - 1 : place + 2]?.id ?? null
                      void move(item.id, group, before)
                    }
              }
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

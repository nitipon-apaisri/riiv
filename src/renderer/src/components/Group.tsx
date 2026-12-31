import { useState, type DragEvent } from 'react'
import type { ListState } from '@shared/api'
import { glide } from '../glide'
import { inView, type Group as GroupData } from '../lib/list'
import { changeLook, useStore } from '../store'
import { Icon } from './Icon'
import { DRAG_TYPE, ItemRow, MARKS, ROWS, stepOf } from './ItemRow'

const CATEGORY_TYPE = 'application/x-riiv-category'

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
    useStore.setState({ problem: 'Couldn’t move this app. Try again.' })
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
    useStore.setState({ problem: 'Couldn’t move this category. Try again.' })
  }
}

/**
 * The row that a drop at this point goes before: the first one whose middle is still ahead, as in
 * reading. Null is the end of the category. A drop between two rows counts too.
 */
function placeAt({ currentTarget, clientX, clientY }: DragEvent, sideways: boolean): string | null {
  const next = [...currentTarget.querySelectorAll('li')].find((row) => {
    const { top, bottom, left, width, height } = row.getBoundingClientRect()
    if (!sideways) return clientY < top + height / 2
    return clientY < top || (clientY <= bottom && clientX < left + width / 2)
  })
  return next?.dataset['glide'] ?? null
}

/** In the first half of a category, a dragged one goes before it. */
function isFirstHalf(event: DragEvent, sideways: boolean): boolean {
  const { top, height, left, width } = event.currentTarget.getBoundingClientRect()
  return sideways ? event.clientX < left + width / 2 : event.clientY < top + height / 2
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
  const layout = useStore((s) => s.look.layout)
  const collapsed = useStore((s) => s.look.collapsed)
  const hasApps = useStore((s) => s.items.length > 0)
  /** A search opens every category, or what it found would be out of view. */
  const searching = useStore((s) => s.query.trim() !== '')
  const folded = collapsed.includes(group.id)
  const open = searching || !folded
  /** Apps sit side by side, and in the icon grid small categories do too. */
  const isGrid = layout === 'icon-grid'
  const sideways = isGrid || layout === 'cards'
  // Where a drop would go, undefined while nothing is over it.
  const [over, setOver] = useState<string | null>()
  const [side, setSide] = useState<keyof typeof MARKS>()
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
        if (types.includes(CATEGORY_TYPE)) {
          const first = isFirstHalf(event, isGrid)
          setSide(isGrid ? (first ? 'left' : 'right') : first ? 'above' : 'below')
        } else if (types.includes(DRAG_TYPE)) setOver(isSorted ? null : placeAt(event, sideways))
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
          const before = isFirstHalf(event, isGrid) ? group.id : next
          // Dropped where it already is.
          const after = groups[groups.findIndex((g) => g.id === category) + 1]?.id ?? null
          if (before !== category && before !== after) void moveCategory(category, before)
        } else if (id) void move(id, group, isSorted ? null : placeAt(event, sideways))
      }}
      // Room for its apps, so small categories share a line. Two at least, for the heading.
      style={isGrid ? { flexBasis: `${Math.max(group.items.length, 2) * 6 - 0.25}rem` } : undefined}
      className={`group/category mb-1 min-w-0 break-inside-avoid rounded-[9px] pt-2 pb-2 ${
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
          const step = event.altKey && stepOf(event.key, isGrid)
          if (!step) return
          event.preventDefault()
          if (!groups[index + step]) return
          // Before the one above, or before the one after the next.
          void moveCategory(group.id, groups[step < 0 ? index - 1 : index + 2]?.id ?? null)
        }}
        className="px-2.5 pb-2"
      >
        <div className="flex items-center gap-3">
          <h2 className="min-w-0 font-semibold">
            <button
              type="button"
              aria-expanded={open}
              aria-disabled={searching}
              onClick={() => {
                if (searching) return
                const others = collapsed.filter((id) => id !== group.id)
                glide(() => changeLook({ collapsed: folded ? others : [...others, group.id] }))
              }}
              className="-mx-1 flex max-w-[calc(100%+0.5rem)] items-center gap-1 rounded-[7px] px-1 not-aria-disabled:hover:bg-accent"
            >
              <Icon name="chevron" className={`flex-none ${open ? '' : '-rotate-90'}`} />
              <span className="truncate">{group.label}</span>
            </button>
          </h2>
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
          <span className="ml-auto flex-none text-[12px] text-muted-foreground tabular-nums">
            {group.installed}/{group.total}
          </span>
        </div>
        <progress
          aria-label={`${group.label} installed`}
          value={group.installed}
          max={group.total || 1}
          // Amber means that something is still missing.
          className={`mt-1.5 block h-0.5 w-full ${
            group.installed === group.total ? 'text-muted-foreground/55' : ''
          }`}
        />
      </header>
      {!open ? null : group.items.length > 0 ? (
        <ul className={ROWS[layout]}>
          {group.items.map((item, place) => (
            <ItemRow
              key={item.id}
              item={item}
              mark={
                over === item.id
                  ? sideways
                    ? 'left'
                    : 'above'
                  : over === null && !isSorted && place === group.items.length - 1
                    ? sideways
                      ? 'right'
                      : 'below'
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
          {hasApps ? 'Empty. Drag an app here.' : 'Empty'}
        </p>
      )}
    </section>
  )
}

import { useState } from 'react'
import type { Group as GroupData } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { DRAG_TYPE, ItemRow } from './ItemRow'

async function move(id: string, category: string): Promise<void> {
  const { items } = useStore.getState()
  if (items.find((item) => item.id === id)?.category === category) return
  try {
    useStore.setState(await window.api.moveItem(id, category))
  } catch {
    useStore.setState({ problem: "Couldn't move this app. Try again." })
  }
}

/** One category and its rows. A row can be dropped anywhere on it. */
export function Group({ group }: { group: GroupData }) {
  const [over, setOver] = useState(false)
  return (
    <section
      aria-label={group.label}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(DRAG_TYPE)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        const id = event.dataTransfer.getData(DRAG_TYPE)
        if (id) void move(id, group.id)
      }}
      className={`group/category mb-1 break-inside-avoid rounded-[9px] pt-2 pb-2 ${
        over ? 'bg-secondary' : ''
      }`}
    >
      <div className="flex items-center gap-3 px-2.5 pb-2">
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
      </div>
      {group.items.length > 0 ? (
        <ul>
          {group.items.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="px-2.5 py-2 text-[12px] text-muted-foreground">Empty. Drag an app here.</p>
      )}
    </section>
  )
}

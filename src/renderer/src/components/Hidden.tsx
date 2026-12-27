import { useState } from 'react'
import type { Item } from '@shared/catalog.schema'
import { glide } from '../glide'
import { Icon } from './Icon'
import { ItemRow } from './ItemRow'

/** Apps that are on the list but out of view. A search opens it. */
export function Hidden({ items, searching }: { items: Item[]; searching: boolean }) {
  const [chosen, setChosen] = useState(false)
  const open = chosen || searching
  return (
    <section aria-label="Hidden" className="pt-2">
      <button
        type="button"
        data-glide="hidden"
        aria-expanded={open}
        onClick={() => glide(() => setChosen(!open))}
        className="flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-muted-foreground hover:bg-accent"
      >
        <Icon name="chevron" className={open ? '' : '-rotate-90'} />
        <span className="font-semibold">Hidden</span>
        <span className="text-[12px] tabular-nums">{items.length}</span>
      </button>
      {open && (
        <ul className="columns-[380px_2] gap-6">
          {items.map((item) => (
            <ItemRow key={item.id} item={item} hidden />
          ))}
        </ul>
      )}
    </section>
  )
}

import { useId, type ComponentProps } from 'react'
import type { Layout } from '@shared/look'
import { inView, SOURCES } from '../../lib/list'
import { changeLook, useStore } from '../../store'
import { Icon } from '../Icon'
import { ItemRow, ROWS, TableHead } from '../ItemRow'

const LAYOUTS: [Layout, string, ComponentProps<typeof Icon>['name']][] = [
  ['list', 'List', 'rows'],
  ['cards', 'Cards', 'cards'],
  ['icon-grid', 'Icon grid', 'dots'],
  ['table', 'Table', 'table']
]

/** Whole rows only, in a preview that is 244 px high in every layout. */
const CLIP: Record<Layout, string> = {
  list: 'max-h-60',
  cards: 'max-h-61',
  'icon-grid': 'max-h-54',
  table: 'max-h-61'
}
/** Enough to fill the preview at its widest, in every layout. */
const MOST = 12

/** Real apps, first one for each kind of source. Only to look at. */
function Preview() {
  const { items, hidden, statuses, look } = useStore()
  const visible = inView({ items, hidden })
  const found = Object.keys(SOURCES).flatMap(
    (source) => visible.find((item) => statuses[item.id]?.source === source) ?? []
  )
  if (found.length === 0) return null
  const rows = [...new Set([...found, ...visible])].slice(0, MOST)
  return (
    <div inert data-preview className="h-67 bg-background p-3 [&_button]:hidden">
      <div className={`@container overflow-hidden ${CLIP[look.layout]}`}>
        {look.layout === 'table' && <TableHead />}
        <ul
          className={
            look.layout === 'list'
              ? 'grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))]'
              : ROWS[look.layout]
          }
        >
          {rows.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </div>
  )
}

function LayoutPicker() {
  const layout = useStore((s) => s.look.layout)
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 pr-2.75 pl-4">
      <span aria-hidden="true">Layout</span>
      <div
        role="radiogroup"
        aria-label="Layout"
        className="flex flex-wrap gap-0.5 rounded-[10px] bg-background p-0.75"
      >
        {LAYOUTS.map(([id, label, icon]) => (
          <label
            key={id}
            className="relative flex h-7 items-center gap-1.75 rounded-[7px] px-3 font-medium whitespace-nowrap text-muted-foreground has-checked:bg-secondary has-checked:text-foreground"
          >
            <input
              type="radio"
              name="layout"
              checked={id === layout}
              onChange={() => changeLook({ layout: id })}
              // The fill alone shows the choice, but Increase Contrast adds the circle.
              className="sr-only accent-primary contrast-more:not-sr-only"
            />
            <Icon name={icon} strokeWidth={icon === 'dots' ? 2.6 : 1.5} className="size-3.5" />
            {label}
          </label>
        ))}
      </div>
    </div>
  )
}

type SwitchProps = {
  title: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** Why the chosen layout can't show it. */
  blocked?: string | false
}
/** The whole row is the label, which also shows that the switch has the keyboard. */
function Switch({ title, hint, checked, onChange, blocked }: SwitchProps) {
  const id = useId()
  return (
    <label className="flex items-center gap-4 px-4 py-2.75 has-disabled:opacity-60">
      <span className="flex min-w-0 flex-1 flex-col">
        <span id={id}>{title}</span>
        <span id={`${id}-hint`} className="text-[12px] leading-4 text-muted-foreground">
          {blocked || hint}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        disabled={!!blocked}
        aria-labelledby={id}
        aria-describedby={`${id}-hint`}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-5.5 w-9 flex-none appearance-none rounded-full bg-secondary before:absolute before:top-0.5 before:left-0.5 before:size-4.5 before:rounded-full before:bg-muted-foreground checked:bg-primary checked:before:translate-x-3.5 checked:before:bg-primary-foreground disabled:bg-secondary disabled:before:bg-muted-foreground motion-safe:before:transition-transform contrast-more:inset-ring contrast-more:inset-ring-foreground"
      />
    </label>
  )
}

/** How the list looks: a preview, and what changes it. */
export function AppList() {
  const { layout, badges, marks } = useStore((s) => s.look)
  return (
    <section className="pb-7">
      <h3 className="pb-3 text-[14px] font-medium">App list</h3>
      <div className="divide-y divide-border overflow-hidden rounded-xl bg-accent">
        <Preview />
        <LayoutPicker />
        <Switch
          title="Source badge"
          hint={layout === 'table' ? 'In its own column' : 'Where an app came from'}
          checked={badges}
          blocked={layout === 'icon-grid' && 'Not shown in the icon grid'}
          onChange={(on) => changeLook({ badges: on })}
        />
        <Switch
          title="Status on the logo"
          hint="Installed, checking or couldn’t check"
          checked={marks}
          blocked={layout === 'table' && 'The table has a status column'}
          onChange={(on) => changeLook({ marks: on })}
        />
      </div>
    </section>
  )
}

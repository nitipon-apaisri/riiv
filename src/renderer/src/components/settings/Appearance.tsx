import { useId, type ReactNode } from 'react'
import { DARK_TONES, iconFile, ICONS, LIGHT_TONES } from '@shared/look'
import { SOURCES } from '../../lib/list'
import { changeLook, useStore } from '../../store'
import { ItemRow } from '../ItemRow'
import { Title } from './parts'

const THEMES = ['system', 'light', 'dark'] as const

const PICTURES = import.meta.glob<string>(
  [
    '../../../../../docs/app-icon/icon.png',
    '../../../../../docs/app-icon/variants/*.png',
    '!../../../../../docs/app-icon/variants/preview.png'
  ],
  { eager: true, query: '?url', import: 'default' }
)

/** 'three-circles' reads as "Three circles". */
const nameOf = (id: string): string => id[0]!.toUpperCase() + id.slice(1).replace('-', ' ')

type ChoicesProps<T extends string> = {
  title: string
  hint?: string
  ids: readonly T[]
  value: T
  onChange: (id: T) => void
  /** For small pictures. The fill alone shows the choice, but Increase Contrast adds the circle. */
  narrow?: boolean
  /** Shown above the name. */
  picture: (id: T) => ReactNode
}
function Choices<T extends string>(props: ChoicesProps<T>) {
  const { title, hint, ids, value, onChange, narrow, picture } = props
  return (
    <section className="pb-7">
      <h3 className="text-[14px] font-medium">{title}</h3>
      {hint && <p className="pt-0.5 text-muted-foreground">{hint}</p>}
      <div
        role="radiogroup"
        aria-label={title}
        className={`-mx-2 grid gap-1 pt-2 ${
          narrow
            ? 'grid-cols-[repeat(auto-fill,minmax(7.75rem,1fr))]'
            : 'grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]'
        }`}
      >
        {ids.map((id) => (
          <label
            key={id}
            className="relative flex flex-wrap items-center gap-2 rounded-lg p-2 hover:bg-accent has-checked:bg-secondary has-[img]:justify-center"
          >
            <input
              type="radio"
              name={title}
              checked={id === value}
              onChange={() => onChange(id)}
              className={`accent-primary ${narrow ? 'sr-only contrast-more:not-sr-only' : ''}`}
            />
            <span aria-hidden="true" className="relative order-first flex w-full justify-center">
              {picture(id)}
            </span>
            {nameOf(id)}
          </label>
        ))}
      </div>
    </section>
  )
}

type CheckProps = {
  title: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}
/** The whole row is the label, which also shows that the checkbox has the keyboard. */
function Check({ title, hint, checked, onChange }: CheckProps) {
  const id = useId()
  return (
    <label className="-mx-2 flex items-center gap-2.5 rounded-lg p-2 hover:bg-accent">
      <input
        type="checkbox"
        aria-labelledby={id}
        aria-describedby={`${id}-hint`}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-3.75 flex-none accent-primary"
      />
      <span className="flex min-w-0 flex-col">
        <span id={id}>{title}</span>
        <span id={`${id}-hint`} className="text-muted-foreground">
          {hint}
        </span>
      </span>
    </label>
  )
}

/** Real rows, one for each kind of source. Only to look at. */
function RowsPreview() {
  const { items, statuses } = useStore()
  const rows = Object.keys(SOURCES).flatMap(
    (source) => items.find((item) => statuses[item.id]?.source === source) ?? []
  )
  if (rows.length === 0) return null
  return (
    <ul
      inert
      data-preview
      className="mb-1 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] rounded-lg border border-border p-1 [&_button]:hidden"
    >
      {rows.map((item) => (
        <ItemRow key={item.id} item={item} />
      ))}
    </ul>
  )
}

/** The list in small. It has its own theme and background, so it is drawn in those colors. */
function Preview({
  theme,
  tone,
  className = ''
}: {
  theme: 'light' | 'dark'
  tone: string
  className?: string
}) {
  return (
    <span
      data-theme={theme}
      data-tone={tone}
      className={`flex h-20 w-full gap-1.5 rounded-md border border-border bg-background p-1.5 ${className}`}
    >
      <span className="flex flex-col gap-1 pt-1">
        <span className="size-1.5 rounded-full bg-foreground" />
        <span className="size-1.5 rounded-full bg-muted-foreground" />
      </span>
      <span className="flex flex-1 flex-col justify-between rounded-sm bg-card p-1.5">
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-1/3 rounded-full bg-foreground" />
          <span className="h-0.5 flex-1 rounded-full bg-ring" />
        </span>
        {['w-1/2', 'w-2/3', 'w-2/5'].map((width) => (
          <span key={width} className="flex items-center justify-between">
            <span className={`h-1 rounded-full bg-muted-foreground ${width}`} />
            <span className="size-1.5 rounded-full bg-ring" />
          </span>
        ))}
      </span>
    </span>
  )
}

export function Appearance() {
  const { theme, light, dark, icon, badges, marks } = useStore((s) => s.look)
  return (
    <>
      <Title>Appearance</Title>
      <Choices
        title="Theme"
        hint="System follows your Mac."
        ids={THEMES}
        value={theme}
        onChange={(id) => changeLook({ theme: id })}
        picture={(id) => (
          <>
            {id !== 'dark' && <Preview theme="light" tone={light} />}
            {id === 'dark' && <Preview theme="dark" tone={dark} />}
            {id === 'system' && (
              <Preview
                theme="dark"
                tone={dark}
                className="absolute inset-0 [clip-path:inset(0_0_0_50%)]"
              />
            )}
          </>
        )}
      />
      <Choices
        title="Light background"
        ids={LIGHT_TONES}
        value={light}
        onChange={(id) => changeLook({ light: id })}
        picture={(id) => <Preview theme="light" tone={id} />}
      />
      <Choices
        title="Dark background"
        ids={DARK_TONES}
        value={dark}
        onChange={(id) => changeLook({ dark: id })}
        picture={(id) => <Preview theme="dark" tone={id} />}
      />
      <section className="pb-7">
        <h3 className="pb-2 text-[14px] font-medium">App list</h3>
        <RowsPreview />
        <Check
          title="Source badge"
          hint="Where an app came from, after its name"
          checked={badges}
          onChange={(on) => changeLook({ badges: on })}
        />
        <Check
          title="Status on the logo"
          hint="A mark for installed, checking and couldn’t check"
          checked={marks}
          onChange={(on) => changeLook({ marks: on })}
        />
      </section>
      <Choices
        narrow
        title="App icon"
        hint="In the Dock while the app is open. Finder keeps the original."
        ids={ICONS}
        value={icon}
        onChange={(id) => changeLook({ icon: id })}
        picture={(id) => (
          <img
            src={PICTURES[`../../../../../docs/app-icon/${iconFile(id)}`]}
            alt=""
            className="size-14"
          />
        )}
      />
    </>
  )
}

import { type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import {
  DARK_TONES,
  DEFAULT_BLUR,
  iconFile,
  ICONS,
  LIGHT_TONES,
  MAX_BLUR,
  MIN_OPACITY,
  ZOOMS,
  type Look
} from '@shared/look'
import { changeLook, useStore } from '../store'
import { Select } from './Dialog'

const THEMES = [
  ['system', 'System'],
  ['light', 'Light'],
  ['dark', 'Dark']
] as const

const PICTURES = import.meta.glob<string>(
  [
    '../../../../docs/app-icon/icon.png',
    '../../../../docs/app-icon/variants/*.png',
    '!../../../../docs/app-icon/variants/preview.png'
  ],
  { eager: true, query: '?url', import: 'default' }
)

/** 'three-circles' reads as "Three circles". */
const nameOf = (id: string): string => id[0]!.toUpperCase() + id.slice(1).replace('-', ' ')

type ChoicesProps<T extends string> = {
  label: string
  ids: readonly T[]
  value: T
  onChange: (id: T) => void
  sample: (id: T) => ReactNode
}
function Choices<T extends string>({ label, ids, value, onChange, sample }: ChoicesProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid w-105 max-w-[65%] flex-none grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-1"
    >
      {ids.map((id) => (
        <label
          key={id}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent has-checked:bg-secondary has-[[data-tone]]:flex-wrap has-[[data-tone]]:py-2"
        >
          <input
            type="radio"
            name={label}
            checked={id === value}
            onChange={() => onChange(id)}
            className="accent-primary"
          />
          {sample(id)}
          {nameOf(id)}
        </label>
      ))}
    </div>
  )
}
/** The list in small. It has its own theme and background, so it is drawn in those colors. */
function Preview({ theme, tone }: { theme: 'light' | 'dark'; tone: string }) {
  return (
    <span
      aria-hidden="true"
      data-theme={theme}
      data-tone={tone}
      className="order-first flex h-17 w-full gap-1.5 rounded-md border border-border bg-background p-1.5"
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

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-17 items-center justify-between gap-6 border-b border-border py-3.5">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] tabular-nums">{title}</span>
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </div>
  )
}

type SliderProps = {
  label: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
}
function Slider({ label, min, max, value, onChange }: SliderProps) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(event.target.valueAsNumber)}
      style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      className="w-60 flex-none"
    />
  )
}

function ActionButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="h-8 flex-none rounded-lg bg-secondary px-3.5 font-medium"
      {...props}
    />
  )
}

export function Settings() {
  const { theme, light, dark, icon, opacity, blur, zoom } = useStore((s) => s.look)
  const deleted = useStore((s) => s.deleted)
  const notice = useStore((s) => s.notice)

  async function run(action: () => Promise<void>, problem: string): Promise<void> {
    useStore.setState({ problem: null, notice: '' })
    await action().catch(() => useStore.setState({ problem }))
  }
  const exportList = () =>
    run(async () => {
      const result = await window.api.exportList()
      if (!result) return
      if ('error' in result) useStore.setState({ problem: result.error })
      else useStore.setState({ notice: `Saved as ${result.name}` })
    }, "Couldn't save the file. Try another folder.")
  const restore = () =>
    run(async () => {
      useStore.setState({ ...(await window.api.restoreItems()), notice: 'Restored' })
      // The button is gone with the last deleted app.
      document.querySelector('main')?.focus()
    }, "Couldn't restore them. Try again.")

  return (
    <div className="mx-auto flex max-w-180 flex-col px-3 pt-4 pb-2">
      <h1 className="pb-3 text-[22px] leading-7 font-semibold tracking-[-0.015em]">Appearance</h1>
      <Row title="Theme">
        <div
          role="group"
          aria-label="Theme"
          className="flex flex-none gap-0.5 rounded-[10px] bg-accent p-0.75"
        >
          {THEMES.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={theme === id}
              onClick={() => changeLook({ theme: id })}
              className="h-7.5 rounded-[7px] px-4 font-medium text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              {label}
            </button>
          ))}
        </div>
      </Row>
      <Row title="Light background">
        <Choices
          label="Light background"
          ids={LIGHT_TONES}
          value={light}
          onChange={(id) => changeLook({ light: id })}
          sample={(id) => <Preview theme="light" tone={id} />}
        />
      </Row>
      <Row title="Dark background">
        <Choices
          label="Dark background"
          ids={DARK_TONES}
          value={dark}
          onChange={(id) => changeLook({ dark: id })}
          sample={(id) => <Preview theme="dark" tone={id} />}
        />
      </Row>
      <Row title="App icon" hint="In the Dock while the app is open. Finder keeps the original.">
        <Choices
          label="App icon"
          ids={ICONS}
          value={icon}
          onChange={(id) => changeLook({ icon: id })}
          sample={(id) => (
            <img
              src={PICTURES[`../../../../docs/app-icon/${iconFile(id)}`]}
              alt=""
              className="size-9 flex-none"
            />
          )}
        />
      </Row>
      <Row title={`Window opacity: ${opacity}`} hint="Fades the background, not the text">
        <Slider
          label="Window opacity"
          min={MIN_OPACITY}
          max={100}
          value={opacity}
          onChange={(value) => changeLook({ opacity: value })}
        />
      </Row>
      <Row
        title={`Window blur radius: ${blur}`}
        hint={opacity === 100 ? 'Lower the opacity to see the blur' : 'Softens what shows through'}
      >
        <Slider
          label="Window blur radius"
          min={0}
          max={MAX_BLUR}
          value={blur}
          onChange={(value) => changeLook({ blur: value })}
        />
      </Row>
      <Row title="Zoom" hint="Makes everything in the app larger or smaller">
        <div className="w-60 flex-none">
          <Select
            aria-label="Zoom"
            value={zoom}
            onChange={(event) => changeLook({ zoom: Number(event.target.value) as Look['zoom'] })}
            className="h-9 w-full rounded-lg bg-accent px-2.5"
          >
            {ZOOMS.map((value) => (
              <option key={value} value={value}>
                {value}%
              </option>
            ))}
          </Select>
        </div>
      </Row>
      <div className="self-end pt-4">
        <ActionButton onClick={() => changeLook({ opacity: 100, blur: DEFAULT_BLUR, zoom: 100 })}>
          Reset to default
        </ActionButton>
      </div>

      <div className="flex items-baseline gap-3 pt-6 pb-3">
        <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.015em]">My list</h1>
        <span role="status" className="text-muted-foreground">
          {notice}
        </span>
      </div>
      <Row
        title="Export"
        hint="Saves your list, links and appearance to a file. Keep it somewhere a reset can’t reach, such as iCloud Drive."
      >
        <ActionButton onClick={() => void exportList()}>Export…</ActionButton>
      </Row>
      <Row title="Import" hint="Replaces your list, links and appearance with the ones in a file">
        <ActionButton onClick={() => useStore.setState({ form: { kind: 'import' } })}>
          Import…
        </ActionButton>
      </Row>
      {deleted > 0 && (
        <Row
          title="Restore deleted apps"
          hint={`Brings back ${deleted === 1 ? '1 built-in item' : `${deleted} built-in items`} you deleted`}
        >
          <ActionButton onClick={() => void restore()}>Restore</ActionButton>
        </Row>
      )}
    </div>
  )
}

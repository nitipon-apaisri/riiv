import { create } from 'zustand'
import type { Problem, SavedState, Snapshot } from '@shared/api'
import type { Look } from '@shared/look'
import { glide } from './glide'
import type { Tab } from './lib/list'

/** The form that is open. A null ID adds a new one. */
type Form =
  | { kind: 'guide' }
  | { kind: 'import' }
  | { kind: 'export' }
  | { kind: 'scan' }
  | { kind: 'item'; id: string | null; focus?: 'link'; problem?: Problem }
  | { kind: 'category'; id: string | null }

export type Section = 'appearance' | 'window' | 'backup' | 'news'

export type State = Snapshot &
  SavedState & {
    view: 'list' | 'settings'
    /** The open part of Settings. */
    section: Section
    tab: Tab
    query: string
    /** Null until it is first shown. Its shell keeps running while it is hidden. */
    terminal: 'shown' | 'hidden' | null
    form: Form | null
    /** Something that went wrong outside a form. */
    problem: string | null
    /** Unticked in the last export. */
    leftOut: string[]
    /** Where a row or category went, for screen readers. */
    moved: string
    /** What just went well, shown in Settings. */
    notice: string
  }

export const useStore = create<State>()(() => ({
  items: [],
  categories: [],
  links: {},
  hidden: [],
  deleted: 0,
  leftOut: [],
  // From main, so the first paint is already right.
  look: JSON.parse(new URLSearchParams(location.search).get('look')!),
  view: 'list',
  section: 'appearance',
  form: null,
  problem: null,
  notice: '',
  moved: '',
  checking: true,
  statuses: {},
  tab: 'all',
  query: '',
  terminal: null
}))

export function toggleTerminal(): void {
  useStore.setState(({ terminal, form }) => ({
    // The panel is out of reach behind a form.
    terminal: form ? terminal : terminal === 'shown' ? 'hidden' : 'shown'
  }))
  void window.api.setTerminalOpen(useStore.getState().terminal === 'shown')
}

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => {
    const show = () => useStore.setState(snapshot)
    // The only order that a check can change.
    if (useStore.getState().look.sort === 'missing') glide(show)
    else show()
  })
  // What was typed in an open form would be lost.
  window.api.onGuide(() => useStore.setState(({ form }) => ({ form: form ?? { kind: 'guide' } })))
  window.api.onToggleTerminal(toggleTerminal)
  // The menu has it too, but only knows the key by its character, which other keyboards don't have.
  addEventListener('keydown', (event) => {
    if (!event.ctrlKey || event.code !== 'Backquote' || event.repeat) return
    event.preventDefault()
    toggleTerminal()
  })
  const { snapshot, firstLaunch, ...saved } = await window.api.load()
  useStore.setState({ ...saved, ...snapshot, ...(firstLaunch && { form: { kind: 'guide' } }) })
}

/** Shown at once, then saved. */
export function changeLook(change: Partial<Look>): void {
  useStore.setState(({ look }) => ({ look: { ...look, ...change }, problem: null }))
  window.api.setLook(change).catch(() => {
    useStore.setState({ problem: "Couldn't save this setting. Try again." })
  })
}

import { create } from 'zustand'
import type { Problem, SavedState, Snapshot } from '@shared/api'
import type { Look } from '@shared/look'
import type { Tab } from './lib/list'

/** The form that is open. A null ID adds a new one. */
type Form =
  | { kind: 'choice' }
  | { kind: 'import' }
  | { kind: 'item'; id: string | null; focus?: 'link'; problem?: Problem }
  | { kind: 'category'; id: string | null }

export type Section = 'appearance' | 'window' | 'backup'

type State = Snapshot &
  SavedState & {
    view: 'list' | 'settings'
    /** The open part of Settings. */
    section: Section
    tab: Tab
    query: string
    form: Form | null
    /** Something that went wrong outside a form. */
    problem: string | null
    /** Where a row went, for screen readers. */
    moved: string
    /** What just went well, shown in Settings. */
    notice: string
  }

export const useStore = create<State>()(() => ({
  items: [],
  categories: [],
  links: {},
  deleted: 0,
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
  query: ''
}))

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => useStore.setState(snapshot))
  const { snapshot, ...saved } = await window.api.load()
  useStore.setState({ ...saved, ...snapshot })
}

/** Shown at once, then saved. */
export function changeLook(change: Partial<Look>): void {
  useStore.setState(({ look }) => ({ look: { ...look, ...change }, problem: null }))
  window.api.setLook(change).catch(() => {
    useStore.setState({ problem: "Couldn't save this setting. Try again." })
  })
}

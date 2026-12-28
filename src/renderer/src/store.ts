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
  query: ''
}))

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => {
    const show = () => useStore.setState(snapshot)
    // The only order that a check can change.
    if (useStore.getState().look.sort === 'missing') glide(show)
    else show()
  })
  // What was typed in an open form would be lost.
  window.api.onGuide(() => useStore.setState(({ form }) => ({ form: form ?? { kind: 'guide' } })))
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

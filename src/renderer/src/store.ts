import { create } from 'zustand'
import type { ListState, Problem, Snapshot } from '@shared/api'
import type { Tab } from './lib/list'

/** The form that is open. A null ID adds a new one. */
type Form =
  | { kind: 'choice' }
  | { kind: 'item'; id: string | null; focus?: 'link'; problem?: Problem }
  | { kind: 'category'; id: string | null }

type State = Snapshot &
  ListState & {
    tab: Tab
    query: string
    form: Form | null
    /** Something that went wrong outside a form. */
    problem: string | null
  }

export const useStore = create<State>()(() => ({
  items: [],
  categories: [],
  links: {},
  form: null,
  problem: null,
  checking: true,
  statuses: {},
  tab: 'all',
  query: ''
}))

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => useStore.setState(snapshot))
  const { snapshot, ...list } = await window.api.load()
  useStore.setState({ ...list, ...snapshot })
}

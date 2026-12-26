import { create } from 'zustand'
import type { Snapshot } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import type { Links } from '@shared/link'
import type { Tab } from './lib/list'

/** The row whose link is being edited, with a problem to show from the start. */
type Editing = { id: string; error?: string }

type State = Snapshot & {
  items: Item[]
  links: Links
  tab: Tab
  query: string
  editing: Editing | null
}

export const useStore = create<State>()(() => ({
  items: [],
  links: {},
  editing: null,
  checking: true,
  statuses: {},
  tab: 'all',
  query: ''
}))

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => useStore.setState(snapshot))
  const { items, snapshot, links } = await window.api.load()
  useStore.setState({ items, links, ...snapshot })
}

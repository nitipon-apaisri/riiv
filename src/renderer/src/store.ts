import { create } from 'zustand'
import type { Snapshot } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import type { Tab } from './lib/list'

type State = Snapshot & { items: Item[]; tab: Tab; query: string }

export const useStore = create<State>()(() => ({
  items: [],
  checking: true,
  statuses: {},
  tab: 'all',
  query: ''
}))

export async function connect(): Promise<void> {
  window.api.onSnapshot((snapshot) => useStore.setState(snapshot))
  const { items, snapshot } = await window.api.load()
  useStore.setState({ items, ...snapshot })
}

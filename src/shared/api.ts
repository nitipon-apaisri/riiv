import type { Item } from './catalog.schema'
import type { Links } from './link'
import type { List } from './list'
import type { Look } from './look'
import type { Status } from './types'

/** An item with no status hasn't been checked yet. */
export type Snapshot = { checking: boolean; statuses: Record<string, Status> }

export type ListState = List & {
  links: Links
  /** How many built-in items the user deleted. */
  deleted: number
}
/** Everything that is saved. */
export type SavedState = ListState & { look: Look }
/** What is wrong with a form, and the field it is about. */
export type Problem = { error: string; field?: string }

export type ItemInput = {
  /** Null for a new one, which needs `detect`. */
  id: string | null
  name: string
  description: string
  category: string
  link: string
  detect?: Item['detect']
}

/** Everything the interface can ask of the main process. */
export type Api = {
  load(): Promise<SavedState & { snapshot: Snapshot }>
  onSnapshot(listener: (snapshot: Snapshot) => void): void
  check(): Promise<void>
  /** The installed app's own icon, as a data URL. Null when there is none. */
  appIcon(id: string): Promise<string | null>
  setLook(change: Partial<Look>): Promise<void>
  /** Opens the item's link in the browser. Gives back what is wrong if it can't. */
  openLink(id: string): Promise<string | null>
  /** Lets the user choose an app on this Mac. Null when they cancel. */
  pickApp(): Promise<{ name: string; detect: Item['detect'] } | Problem | null>
  saveItem(input: ItemInput): Promise<ListState | Problem>
  /** Puts it before another item, or last when `before` is null. */
  moveItem(id: string, category: string, before: string | null): Promise<ListState>
  deleteItem(id: string): Promise<ListState>
  /** Brings back every built-in item the user deleted. */
  restoreItems(): Promise<ListState>
  /** A null ID adds one. */
  saveCategory(input: { id: string | null; label: string }): Promise<ListState | Problem>
  /** Its items go to `moveTo`, null when it has none. */
  deleteCategory(id: string, moveTo: string | null): Promise<ListState>
  /** Lets the user choose where to save. Null when they cancel. */
  exportList(): Promise<{ name: string } | Problem | null>
  /** Lets the user choose a file, which replaces everything. Null when they cancel. */
  importList(): Promise<SavedState | Problem | null>
}

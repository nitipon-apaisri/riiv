import type { Item } from './catalog.schema'
import type { Links } from './link'
import type { Status } from './types'

export type Theme = 'system' | 'light' | 'dark'

/** An item with no status hasn't been checked yet. */
export type Snapshot = { checking: boolean; statuses: Record<string, Status> }

/** Everything the interface can ask of the main process. */
export type Api = {
  load(): Promise<{ items: Item[]; snapshot: Snapshot; links: Links }>
  onSnapshot(listener: (snapshot: Snapshot) => void): void
  check(): Promise<void>
  /** The installed app's own icon, as a data URL. Null when there is none. */
  appIcon(id: string): Promise<string | null>
  setTheme(theme: Theme): Promise<void>
  /** Opens the item's link in the browser. Gives back what is wrong if it can't. */
  openLink(id: string): Promise<string | null>
  /** Empty text clears the link, null goes back to the list's own. */
  saveLink(id: string, text: string | null): Promise<{ links: Links } | { error: string }>
}

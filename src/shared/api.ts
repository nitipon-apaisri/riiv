import type { Item } from './catalog.schema'
import type { Links } from './link'
import type { List } from './list'
import type { Look } from './look'
import type { Status } from './types'

/** An item with no status hasn't been checked yet. */
export type Snapshot = { checking: boolean; statuses: Record<string, Status> }

export type ListState = List & {
  links: Links
  /** IDs of the items that are out of view. */
  hidden: string[]
  /** How many built-in items are not on the list. A new list has none of them. */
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

/** Something on this Mac that isn't on the list. */
export type Found = Required<Pick<ItemInput, 'name' | 'description' | 'link' | 'detect'>> & {
  kind: 'app' | 'tool'
  /** Null when the user has to choose. */
  category: string | null
}
/** `errors` says what couldn't be read. The rest is still in `found`. */
export type Scan = { found: Found[]; errors: string[] }

export type TerminalSize = { cols: number; rows: number }

/** Everything the interface can ask of the main process. */
export type Api = {
  /**
   * `leftOut` holds the IDs that were not in the last export. `firstLaunch` is true once, when
   * there were no settings yet.
   */
  load(): Promise<SavedState & { snapshot: Snapshot; leftOut: string[]; firstLaunch: boolean }>
  onSnapshot(listener: (snapshot: Snapshot) => void): void
  /** "Getting Started" in the Help menu. */
  onGuide(listener: () => void): void
  check(): Promise<void>
  /**
   * Starts the user's shell, and ends the one before. Gives back what is wrong if it can't.
   * The terminal calls are for the terminal component alone: nothing else may type into the shell.
   */
  startTerminal(size: TerminalSize): Promise<string | null>
  /** What the user types or pastes. */
  writeTerminal(data: string): Promise<void>
  resizeTerminal(size: TerminalSize): Promise<void>
  /** Tells how many characters were drawn, so a flood of output can wait. */
  terminalDrawn(length: number): Promise<void>
  onTerminalData(listener: (data: string) => void): void
  onTerminalExit(listener: () => void): void
  /** Whether something like VoiceOver is on. */
  hasScreenReader(): Promise<boolean>
  /** For the name of the item in the View menu. */
  setTerminalOpen(open: boolean): Promise<void>
  /** "Show Terminal" or "Hide Terminal" in the View menu. */
  onToggleTerminal(listener: () => void): void
  /** The installed app's own icon, as a data URL. Null when there is none. */
  appIcon(id: string): Promise<string | null>
  setLook(change: Partial<Look>): Promise<void>
  /** Opens the item's link in the browser. Gives back what is wrong if it can't. */
  openLink(id: string): Promise<string | null>
  /** Opens the user manual in the browser. */
  openManual(): Promise<void>
  /** Lets the user choose an app on this Mac. Null when they cancel. */
  pickApp(): Promise<{ name: string; detect: Item['detect'] } | Problem | null>
  saveItem(input: ItemInput): Promise<ListState | Problem>
  /** Looks for apps and tools on this Mac that aren't on the list. */
  scan(): Promise<Scan>
  /** Adds all of them, or none when something is wrong with one. */
  addItems(inputs: ItemInput[]): Promise<ListState | Problem>
  /** Puts it before another item, or last when `before` is null. */
  moveItem(id: string, category: string, before: string | null): Promise<ListState>
  /** Takes it out of view, or back into it. */
  hideItem(id: string, hidden: boolean): Promise<ListState>
  deleteItem(id: string): Promise<ListState>
  /** Puts every built-in item on the list. */
  restoreItems(): Promise<ListState>
  /** A null ID adds one. */
  saveCategory(input: { id: string | null; label: string }): Promise<ListState | Problem>
  /** Puts it before another category, or last when `before` is null. */
  moveCategory(id: string, before: string | null): Promise<ListState>
  /** Its items go to `moveTo`, null when it has none. */
  deleteCategory(id: string, moveTo: string | null): Promise<ListState>
  /** Lets the user choose where to save, without some items. Null when they cancel. */
  exportList(leftOut: string[]): Promise<{ name: string } | Problem | null>
  /** Lets the user choose a file, which replaces everything. Null when they cancel. */
  importList(): Promise<SavedState | Problem | null>
}

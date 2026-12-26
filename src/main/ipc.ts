import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import {
  BrowserWindow,
  dialog,
  ipcMain,
  nativeImage,
  nativeTheme,
  shell,
  systemPreferences
} from 'electron'
import { z } from 'zod'
import catalog from '../../catalog/catalog.json'
import type { Api, ListState, Problem, Snapshot } from '../shared/api'
import { catalogSchema, type Item } from '../shared/catalog.schema'
import { linkOf } from '../shared/link'
import { mergeList } from '../shared/list'
import { createChecker } from './checker'
import { detectAll } from './detect'
import { appDirs, identifyApp } from './detect/apps'
import { BREW_PATHS } from './detect/homebrew'
import { run } from './detect/run'
import * as edits from './edits'
import { LINK_ERROR, webAddress } from './links'
import type { openStore } from './store'

const themeSchema = z.enum(['system', 'light', 'dark'])
const idSchema = z.string()

/** Sets up everything behind `window.api` and gives back the checker. */
export function registerIpc(store: ReturnType<typeof openStore>): ReturnType<typeof createChecker> {
  const builtIn = catalogSchema.parse(catalog)
  const items = (): Item[] => mergeList(builtIn, store.get().list).items
  let snapshot: Snapshot = { checking: false, statuses: {} }

  function publish(next: Snapshot): void {
    snapshot = next
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send('snapshot', next)
  }

  const checker = createChecker(async () => {
    publish({ ...snapshot, checking: true })
    let { statuses } = snapshot
    try {
      statuses = await detectAll(items())
    } finally {
      publish({ checking: false, statuses })
    }
  })

  function itemById(id: unknown): Item {
    const item = items().find((i) => i.id === id)
    if (!item) throw new Error('No such item')
    return item
  }

  const listState = (): ListState => ({
    ...mergeList(builtIn, store.get().list),
    links: store.get().links
  })
  type Edited = Exclude<ReturnType<typeof edits.saveItem>, Problem>
  function save(edited: Edited): ListState {
    store.set(edited)
    return listState()
  }

  type Handlers = { [K in keyof Api]: (...args: unknown[]) => ReturnType<Api[K]> }
  const handlers: Omit<Handlers, 'onSnapshot'> = {
    load: async () => ({ ...listState(), snapshot }),
    check: async () => checker.request(),
    appIcon: async (id) => {
      const path = snapshot.statuses[itemById(id).id]?.path
      if (!path?.endsWith('.app')) return null
      // Not app.getFileIcon: on macOS 27 it gives every app the same blank icon.
      const icon = await nativeImage.createThumbnailFromPath(await realpath(path), {
        width: 32,
        height: 32
      })
      return icon.toDataURL({ scaleFactor: 2 })
    },
    setTheme: async (input) => {
      const theme = themeSchema.parse(input)
      // Switching back to what the Mac uses means following the Mac again.
      const systemTheme =
        systemPreferences.getUserDefault('AppleInterfaceStyle', 'string') === 'Dark'
          ? 'dark'
          : 'light'
      nativeTheme.themeSource = theme === systemTheme ? 'system' : theme
      store.set({ theme: nativeTheme.themeSource })
    },
    openLink: async (id) => {
      // Checked again here, because the saved file can be edited by hand.
      const url = webAddress(linkOf(itemById(id), store.get().links))
      if (!url) return LINK_ERROR
      await shell.openExternal(url)
      return null
    },
    pickApp: async () => {
      const { filePaths } = await dialog.showOpenDialog({
        defaultPath: '/Applications',
        buttonLabel: 'Choose',
        properties: ['openFile'],
        filters: [{ name: 'Apps', extensions: ['app'] }]
      })
      const [path] = filePaths
      if (!path) return null
      const home = homedir()
      const app = await identifyApp(run, path, {
        home,
        appDirs: appDirs(home),
        brewPaths: BREW_PATHS
      })
      return app ?? { error: "Couldn't read this app. Choose another one.", field: 'detect' }
    },
    saveItem: async (input) => {
      const edited = edits.saveItem(builtIn, store.get(), input)
      if ('error' in edited) return edited
      const before = items().length
      const state = save(edited)
      if (state.items.length > before) checker.request()
      return state
    },
    moveItem: async (id, category) =>
      save(edits.moveItem(builtIn, store.get(), idSchema.parse(id), idSchema.parse(category))),
    deleteItem: async (id) => save(edits.deleteItem(builtIn, store.get(), idSchema.parse(id))),
    saveCategory: async (input) => {
      const edited = edits.saveCategory(builtIn, store.get(), input)
      return 'error' in edited ? edited : save(edited)
    },
    deleteCategory: async (id, moveTo) =>
      save(
        edits.deleteCategory(
          builtIn,
          store.get(),
          idSchema.parse(id),
          idSchema.nullable().parse(moveTo)
        )
      )
  }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (_event, ...args: unknown[]) => handler(...args))
  }
  return checker
}

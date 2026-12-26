import { realpath } from 'node:fs/promises'
import {
  BrowserWindow,
  ipcMain,
  nativeImage,
  nativeTheme,
  shell,
  systemPreferences
} from 'electron'
import { z } from 'zod'
import catalog from '../../catalog/catalog.json'
import type { Api, Snapshot } from '../shared/api'
import { catalogSchema, type Item } from '../shared/catalog.schema'
import { linkOf } from '../shared/link'
import { createChecker } from './checker'
import { detectAll } from './detect'
import { changeLink, webAddress } from './links'
import type { openStore } from './store'

const themeSchema = z.enum(['system', 'light', 'dark'])
const LINK_ERROR = 'Enter a web address, such as https://example.com'

/** Sets up everything behind `window.api` and gives back the checker. */
export function registerIpc(store: ReturnType<typeof openStore>): ReturnType<typeof createChecker> {
  const items = catalogSchema.parse(catalog)
  let snapshot: Snapshot = { checking: false, statuses: {} }

  function publish(next: Snapshot): void {
    snapshot = next
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send('snapshot', next)
  }

  const checker = createChecker(async () => {
    publish({ ...snapshot, checking: true })
    let { statuses } = snapshot
    try {
      statuses = await detectAll(items)
    } finally {
      publish({ checking: false, statuses })
    }
  })

  function itemById(id: unknown): Item {
    const item = items.find((i) => i.id === id)
    if (!item) throw new Error('No such item')
    return item
  }

  type Handlers = { [K in keyof Api]: (...args: unknown[]) => ReturnType<Api[K]> }
  const handlers: Omit<Handlers, 'onSnapshot'> = {
    load: async () => ({ items, snapshot, links: store.get().links }),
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
    saveLink: async (id, input) => {
      const text = z.string().max(2000).nullable().parse(input)
      const links = changeLink(store.get().links, itemById(id), text)
      if (!links) return { error: LINK_ERROR }
      store.set({ links })
      return { links }
    }
  }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (_event, ...args: unknown[]) => handler(...args))
  }
  return checker
}

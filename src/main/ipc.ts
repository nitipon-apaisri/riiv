import { realpath } from 'node:fs/promises'
import { BrowserWindow, ipcMain, nativeImage, nativeTheme } from 'electron'
import { z } from 'zod'
import catalog from '../../catalog/catalog.json'
import type { Api, Snapshot } from '../shared/api'
import { catalogSchema } from '../shared/catalog.schema'
import { createChecker } from './checker'
import { detectAll } from './detect'

const themeSchema = z.enum(['system', 'light', 'dark'])

/** Sets up everything behind `window.api` and gives back the checker. */
export function registerIpc(): ReturnType<typeof createChecker> {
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

  const handlers: Omit<{ [K in keyof Api]: (input: unknown) => ReturnType<Api[K]> }, 'onSnapshot'> =
    {
      load: async () => ({ items, snapshot }),
      check: async () => checker.request(),
      appIcon: async (input) => {
        const path = snapshot.statuses[z.string().parse(input)]?.path
        if (!path?.endsWith('.app')) return null
        // Not app.getFileIcon: on macOS 27 it gives every app the same blank icon.
        const icon = await nativeImage.createThumbnailFromPath(await realpath(path), {
          width: 32,
          height: 32
        })
        return icon.toDataURL({ scaleFactor: 2 })
      },
      setTheme: async (input) => {
        nativeTheme.themeSource = themeSchema.parse(input)
      }
    }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (_event, input: unknown) => handler(input))
  }
  return checker
}

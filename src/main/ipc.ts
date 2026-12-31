import { readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, nativeImage, nativeTheme, shell } from 'electron'
import { z } from 'zod'
import catalog from '../../catalog/catalog.json'
import type { Api, ListState, Problem, SavedState, Snapshot } from '../shared/api'
import { catalogSchema, type Item } from '../shared/catalog.schema'
import { linkOf } from '../shared/link'
import { mergeList, NO_EDITS } from '../shared/list'
import { lookOf, lookSchema } from '../shared/look'
import { exportText, MAX_SIZE, readImport } from './backup'
import { createChecker } from './checker'
import { detectAll } from './detect'
import { appDirs, identifyApp } from './detect/apps'
import { BREW_PATHS } from './detect/homebrew'
import { run } from './detect/run'
import { scanMac } from './detect/scan'
import * as edits from './edits'
import { LINK_ERROR, MANUAL, webAddress } from './links'
import type { openStore } from './store'
import { createTerminal } from './terminal'
import { setBlur, setDockIcon, setZoom } from './window'

const idSchema = z.string()

/** Sets up everything behind `window.api`. */
export function registerIpc(
  store: ReturnType<typeof openStore>,
  onTerminalOpen: (open: boolean) => void
) {
  const builtIn = catalogSchema.parse(catalog)
  const items = (): Item[] => mergeList(builtIn, store.get().list).items
  let snapshot: Snapshot = { checking: false, statuses: {} }

  function send(channel: string, ...args: unknown[]): void {
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send(channel, ...args)
  }
  function publish(next: Snapshot): void {
    snapshot = next
    send('snapshot', next)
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

  const terminal = createTerminal(
    {
      data: (data) => send('terminalData', data),
      exit: () => send('terminalExit'),
      idle: checker.request
    },
    run
  )

  function itemById(id: unknown): Item {
    const item = items().find((i) => i.id === id)
    if (!item) throw new Error('No such item')
    return item
  }

  const listState = (): ListState => ({
    ...mergeList(builtIn, store.get().list),
    links: store.get().links,
    hidden: store.get().list.hidden,
    deleted: store.get().list.deleted.filter((id) => builtIn.some((item) => item.id === id)).length
  })
  const savedState = (): SavedState => ({ ...listState(), look: lookOf(store.get()) })
  /** The interface applies the opacity itself. */
  function showLook(): void {
    const { theme, zoom } = store.get()
    nativeTheme.themeSource = theme
    for (const win of BrowserWindow.getAllWindows()) {
      setZoom(win, zoom)
      setBlur(win, store.get())
    }
  }
  type Edited = Exclude<ReturnType<typeof edits.saveItem>, Problem>
  function save(edited: Edited): ListState {
    store.set(edited)
    return listState()
  }

  type Handlers = { [K in keyof Api]: (...args: unknown[]) => ReturnType<Api[K]> }
  type Events = 'onSnapshot' | 'onGuide' | 'onTerminalData' | 'onTerminalExit' | 'onToggleTerminal'
  const handlers: Omit<Handlers, Events> = {
    load: async () => {
      const firstLaunch = store.isNew()
      try {
        // A new list starts empty. From here on it is not the first launch.
        if (firstLaunch) {
          store.set({ list: { ...NO_EDITS, deleted: builtIn.map((item) => item.id) } })
        }
      } catch (error) {
        console.error("Couldn't write the settings file", error)
      }
      return { ...savedState(), snapshot, leftOut: store.get().leftOut, firstLaunch }
    },
    check: async () => checker.request(),
    startTerminal: async (size) => {
      try {
        terminal.start(size)
        return null
      } catch (error) {
        console.error("Couldn't start the shell", error)
        return `Couldn’t start the shell: ${error instanceof Error ? error.message : 'unknown error'}`
      }
    },
    writeTerminal: async (data) => terminal.write(data),
    resizeTerminal: async (size) => terminal.resize(size),
    terminalDrawn: async (length) => terminal.drawn(length),
    hasScreenReader: async () => app.accessibilitySupportEnabled,
    setTerminalOpen: async (open) => onTerminalOpen(z.boolean().parse(open)),
    appIcon: async (id) => {
      const path = snapshot.statuses[itemById(id).id]?.path
      if (!path?.endsWith('.app')) return null
      // Not app.getFileIcon: on macOS 27 it gives every app the same blank icon.
      // As large as the icon grid draws it.
      const icon = await nativeImage.createThumbnailFromPath(await realpath(path), {
        width: 48,
        height: 48
      })
      return icon.toDataURL({ scaleFactor: 2 })
    },
    setLook: async (input) => {
      const change = lookSchema.partial().parse(input)
      store.set(change)
      showLook()
      if (change.icon) setDockIcon(change.icon)
    },
    openLink: async (id) => {
      // Checked again here, because the saved file can be edited by hand.
      const url = webAddress(linkOf(itemById(id), store.get().links))
      if (!url) return LINK_ERROR
      await shell.openExternal(url)
      return null
    },
    openManual: () => shell.openExternal(MANUAL),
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
      const found = await identifyApp(run, path, {
        home,
        appDirs: appDirs(home),
        brewPaths: BREW_PATHS
      })
      return found ?? { error: 'Couldn’t read this app. Choose another one.', field: 'detect' }
    },
    saveItem: async (input) => {
      const edited = edits.saveItem(builtIn, store.get(), input)
      if ('error' in edited) return edited
      const before = items().length
      const state = save(edited)
      if (state.items.length > before) checker.request()
      return state
    },
    scan: () => scanMac(builtIn, store.get().list),
    addItems: async (inputs) => {
      const edited = edits.addItems(builtIn, store.get(), inputs)
      if ('error' in edited) return edited
      const state = save(edited)
      checker.request()
      return state
    },
    moveItem: async (id, category, before) =>
      save(
        edits.moveItem(
          builtIn,
          store.get(),
          idSchema.parse(id),
          idSchema.parse(category),
          idSchema.nullable().parse(before)
        )
      ),
    hideItem: async (id, hidden) =>
      save(edits.hideItem(builtIn, store.get(), idSchema.parse(id), z.boolean().parse(hidden))),
    deleteItem: async (id) => save(edits.deleteItem(builtIn, store.get(), idSchema.parse(id))),
    restoreItems: async () => {
      const state = save(edits.restoreItems(store.get()))
      checker.request()
      return state
    },
    saveCategory: async (input) => {
      const edited = edits.saveCategory(builtIn, store.get(), input)
      return 'error' in edited ? edited : save(edited)
    },
    moveCategory: async (id, before) =>
      save(
        edits.moveCategory(
          builtIn,
          store.get(),
          idSchema.parse(id),
          idSchema.nullable().parse(before)
        )
      ),
    deleteCategory: async (id, moveTo) =>
      save(
        edits.deleteCategory(
          builtIn,
          store.get(),
          idSchema.parse(id),
          idSchema.nullable().parse(moveTo)
        )
      ),
    exportList: async (input) => {
      const leftOut = z.array(idSchema).parse(input)
      const text = exportText(builtIn, store.get(), leftOut)
      // Better to hear it now than after the reset. Only a file edited by hand gets here.
      const check = readImport(builtIn, text)
      if ('error' in check)
        return { error: 'Your settings file has a mistake, so it can’t be exported.' }
      const { filePath } = await dialog.showSaveDialog({
        defaultPath: 'RIIV.json',
        filters: [{ name: 'JSON', extensions: ['json'] }]
      })
      if (!filePath) return null
      await writeFile(filePath, text)
      store.set({ leftOut })
      return { name: basename(filePath) }
    },
    importList: async () => {
      const { filePaths } = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }]
      })
      const [path] = filePaths
      if (!path) return null
      let text = ''
      try {
        // Looked at first, so a huge file is never read. Empty text is refused below.
        if ((await stat(path)).size <= MAX_SIZE) text = await readFile(path, 'utf8')
      } catch {
        return { error: 'Couldn’t read this file.' }
      }
      const next = readImport(builtIn, text)
      if ('error' in next) return next
      store.replace(next)
      showLook()
      setDockIcon(next.icon)
      checker.request()
      return savedState()
    }
  }
  for (const [name, handler] of Object.entries(handlers)) {
    ipcMain.handle(name, (event, ...args: unknown[]) => {
      // Only the page itself, not a frame inside it.
      if (event.senderFrame?.parent !== null) throw new Error('Not allowed')
      return handler(...args)
    })
  }
  return { checker, terminal }
}

import { join } from 'node:path'
import { app, BrowserWindow, dialog, Menu, nativeTheme, shell } from 'electron'
import { lookOf, type Look } from '../shared/look'
import { registerIpc } from './ipc'
import { MANUAL } from './links'
import { bringOldSettings, openStore } from './store'
import { buttonPosition, setBlur, setDockIcon } from './window'

function createWindow(look: Look, onFocus: () => void): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 860,
    minHeight: 560,
    show: false,
    title: 'RIIV',
    // Lets the opacity setting show what is behind. The page paints the background.
    transparent: true,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: buttonPosition(look.zoom),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      zoomFactor: look.zoom / 100
    }
  })
  setBlur(win, look)
  win.once('ready-to-show', () => win.show())
  win.on('focus', onFocus)

  // The app is one page: it goes nowhere else and opens nothing.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  // The page needs the look for its first paint, before it can ask for it.
  const query = { look: JSON.stringify(look) }
  if (devUrl) void win.loadURL(`${devUrl}?${new URLSearchParams(query)}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { query })
  return win
}

/** Asks before a running command is stopped, and ends the shell with the window. */
function endWithWindow(
  win: BrowserWindow,
  terminal: ReturnType<typeof registerIpc>['terminal']
): void {
  let asking = false
  async function ask(): Promise<void> {
    asking = true
    const verb = quitting ? 'Quit' : 'Close'
    const { response } = (await terminal.isBusy())
      ? await dialog.showMessageBox(win, {
          type: 'warning',
          message: 'A command is still running in the terminal',
          detail: `${quitting ? 'Quitting' : 'Closing'} now could stop an install halfway.`,
          buttons: [verb, 'Cancel'],
          defaultId: 1,
          cancelId: 1
        })
      : { response: 0 }
    asking = false
    if (response === 0) {
      terminal.end()
      // Stopping the close below also stopped the quit.
      if (quitting) app.quit()
      else win.close()
    } else quitting = false
  }
  win.on('close', (event) => {
    if (!terminal.isRunning()) return
    event.preventDefault()
    if (!asking) void ask()
  })
  // Without a close, such as when the page crashes.
  win.on('closed', terminal.end)
}
let quitting = false

function bringUp(win: BrowserWindow): void {
  if (win.isMinimized()) win.restore()
  win.focus()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win) bringUp(win)
  })

  void app.whenReady().then(() => {
    const dir = app.getPath('userData')
    bringOldSettings(dir)
    const store = openStore(dir)
    // Before the window exists, so it opens in the right theme.
    nativeTheme.themeSource = store.get().theme
    // The default is the app's own icon, which macOS can also tint.
    if (store.get().icon !== 'cream') setDockIcon(store.get().icon)
    const { checker, terminal } = registerIpc(store, showMenu)
    checker.request()
    function open(): BrowserWindow {
      const win = createWindow(lookOf(store.get()), checker.focus)
      endWithWindow(win, terminal)
      win.on('closed', () => showMenu(false))
      return win
    }
    app.on('before-quit', () => (quitting = true))
    /** For a menu item that the page acts on. RIIV can be open without a window. */
    function tellPage(message: 'guide' | 'toggleTerminal'): void {
      const [win] = BrowserWindow.getAllWindows()
      if (win) {
        bringUp(win)
        win.webContents.send(message)
      } else {
        const next = open().webContents
        next.once('did-finish-load', () => next.send(message))
      }
    }
    /** Made again when the terminal opens or closes, because an item can't be renamed. */
    function showMenu(terminalOpen: boolean): void {
      // Electron's own menu can zoom without the setting knowing.
      Menu.setApplicationMenu(
        Menu.buildFromTemplate([
          { role: 'appMenu' },
          { role: 'editMenu' },
          {
            label: 'View',
            submenu: [
              {
                label: terminalOpen ? 'Hide Terminal' : 'Show Terminal',
                accelerator: 'Ctrl+`',
                click: () => tellPage('toggleTerminal')
              },
              { type: 'separator' },
              ...(app.isPackaged
                ? []
                : ([{ role: 'reload' }, { role: 'toggleDevTools' }] as const)),
              { role: 'togglefullscreen' }
            ]
          },
          { role: 'windowMenu' },
          {
            role: 'help',
            submenu: [
              { label: 'Getting Started', click: () => tellPage('guide') },
              {
                label: 'RIIV Manual',
                click: () => {
                  shell
                    .openExternal(MANUAL)
                    .catch((error) => console.error("Couldn't open the manual", error))
                }
              }
            ]
          }
        ])
      )
    }
    showMenu(false)
    open()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) open()
    })
  })

  // On a Mac an app stays open without windows, so nothing quits it here.
  app.on('window-all-closed', () => {})
}

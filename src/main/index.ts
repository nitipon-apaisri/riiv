import { join } from 'node:path'
import { app, BrowserWindow, Menu, nativeTheme, shell } from 'electron'
import { lookOf, type Look } from '../shared/look'
import { registerIpc } from './ipc'
import { openStore } from './store'
import { buttonPosition, setBlur, setDockIcon } from './window'

/** `main` holds released code only, so this is the manual of the latest release. */
const MANUAL = 'https://github.com/nitipon-apaisri/mac-in-time/blob/main/docs/MANUAL.md'

function createWindow(look: Look, onFocus: () => void): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 860,
    minHeight: 560,
    show: false,
    title: 'Mac In Time',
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
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })

  void app.whenReady().then(() => {
    const store = openStore(app.getPath('userData'))
    // Before the window exists, so it opens in the right theme.
    nativeTheme.themeSource = store.get().theme
    // The default is the app's own icon, which macOS can also tint.
    if (store.get().icon !== 'cream') setDockIcon(store.get().icon)
    const checker = registerIpc(store)
    checker.request()
    // Electron's own menu can zoom without the setting knowing.
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        {
          label: 'View',
          submenu: [
            ...(app.isPackaged ? [] : ([{ role: 'reload' }, { role: 'toggleDevTools' }] as const)),
            { role: 'togglefullscreen' }
          ]
        },
        { role: 'windowMenu' },
        {
          role: 'help',
          submenu: [
            {
              label: 'Mac In Time Manual',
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
    createWindow(lookOf(store.get()), checker.focus)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(lookOf(store.get()), checker.focus)
      }
    })
  })

  // On a Mac an app stays open without windows, so nothing quits it here.
  app.on('window-all-closed', () => {})
}

import { join } from 'node:path'
import { app, BrowserWindow, nativeTheme } from 'electron'
import { registerIpc } from './ipc'
import { openStore } from './store'

function createWindow(onFocus: () => void): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 860,
    minHeight: 560,
    show: false,
    title: 'Mac In Time',
    // --window in index.css, so the first frame has the right color.
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1c1d20' : '#fef3e2',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 19 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.once('ready-to-show', () => win.show())
  win.on('focus', onFocus)

  // The app is one page: it goes nowhere else and opens nothing.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) void win.loadURL(devUrl)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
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
    const checker = registerIpc(store)
    checker.request()
    createWindow(checker.focus)
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(checker.focus)
    })
  })

  // On a Mac an app stays open without windows, so nothing quits it here.
  app.on('window-all-closed', () => {})
}

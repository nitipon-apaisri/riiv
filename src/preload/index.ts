import { contextBridge, ipcRenderer } from 'electron'
import type { Api, Snapshot } from '../shared/api'

const api: Api = {
  load: () => ipcRenderer.invoke('load'),
  onSnapshot: (listener) => {
    ipcRenderer.on('snapshot', (_event, snapshot: Snapshot) => listener(snapshot))
  },
  check: () => ipcRenderer.invoke('check'),
  appIcon: (id) => ipcRenderer.invoke('appIcon', id),
  setTheme: (theme) => ipcRenderer.invoke('setTheme', theme),
  openLink: (id) => ipcRenderer.invoke('openLink', id),
  saveLink: (id, text) => ipcRenderer.invoke('saveLink', id, text)
}

contextBridge.exposeInMainWorld('api', api)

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
  pickApp: () => ipcRenderer.invoke('pickApp'),
  saveItem: (input) => ipcRenderer.invoke('saveItem', input),
  moveItem: (id, category) => ipcRenderer.invoke('moveItem', id, category),
  deleteItem: (id) => ipcRenderer.invoke('deleteItem', id),
  saveCategory: (input) => ipcRenderer.invoke('saveCategory', input),
  deleteCategory: (id, moveTo) => ipcRenderer.invoke('deleteCategory', id, moveTo)
}

contextBridge.exposeInMainWorld('api', api)

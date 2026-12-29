import { contextBridge, ipcRenderer } from 'electron'
import type { Api, Snapshot } from '../shared/api'

const api: Api = {
  load: () => ipcRenderer.invoke('load'),
  onSnapshot: (listener) => {
    ipcRenderer.on('snapshot', (_event, snapshot: Snapshot) => listener(snapshot))
  },
  onGuide: (listener) => {
    ipcRenderer.on('guide', () => listener())
  },
  check: () => ipcRenderer.invoke('check'),
  startTerminal: (size) => ipcRenderer.invoke('startTerminal', size),
  writeTerminal: (data) => ipcRenderer.invoke('writeTerminal', data),
  resizeTerminal: (size) => ipcRenderer.invoke('resizeTerminal', size),
  terminalDrawn: (length) => ipcRenderer.invoke('terminalDrawn', length),
  onTerminalData: (listener) => {
    ipcRenderer.on('terminalData', (_event, data: string) => listener(data))
  },
  onTerminalExit: (listener) => {
    ipcRenderer.on('terminalExit', () => listener())
  },
  hasScreenReader: () => ipcRenderer.invoke('hasScreenReader'),
  setTerminalOpen: (open) => ipcRenderer.invoke('setTerminalOpen', open),
  onToggleTerminal: (listener) => {
    ipcRenderer.on('toggleTerminal', () => listener())
  },
  appIcon: (id) => ipcRenderer.invoke('appIcon', id),
  setLook: (change) => ipcRenderer.invoke('setLook', change),
  openLink: (id) => ipcRenderer.invoke('openLink', id),
  openManual: () => ipcRenderer.invoke('openManual'),
  pickApp: () => ipcRenderer.invoke('pickApp'),
  saveItem: (input) => ipcRenderer.invoke('saveItem', input),
  scan: () => ipcRenderer.invoke('scan'),
  addItems: (inputs) => ipcRenderer.invoke('addItems', inputs),
  moveItem: (id, category, before) => ipcRenderer.invoke('moveItem', id, category, before),
  hideItem: (id, hidden) => ipcRenderer.invoke('hideItem', id, hidden),
  deleteItem: (id) => ipcRenderer.invoke('deleteItem', id),
  restoreItems: () => ipcRenderer.invoke('restoreItems'),
  saveCategory: (input) => ipcRenderer.invoke('saveCategory', input),
  moveCategory: (id, before) => ipcRenderer.invoke('moveCategory', id, before),
  deleteCategory: (id, moveTo) => ipcRenderer.invoke('deleteCategory', id, moveTo),
  exportList: (leftOut) => ipcRenderer.invoke('exportList', leftOut),
  importList: () => ipcRenderer.invoke('importList')
}

contextBridge.exposeInMainWorld('api', api)

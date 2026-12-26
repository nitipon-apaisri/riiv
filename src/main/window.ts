import type { BrowserWindow } from 'electron'

/** Keeps the red, yellow and green buttons in the middle of the header, which zoom resizes. */
export const buttonPosition = (zoom: number): { x: number; y: number } => ({
  x: Math.round((16 * zoom) / 100),
  y: Math.round((26 * zoom) / 100 - 7)
})

export function setZoom(win: BrowserWindow, zoom: number): void {
  win.webContents.setZoomFactor(zoom / 100)
  win.setWindowButtonPosition(buttonPosition(zoom))
}

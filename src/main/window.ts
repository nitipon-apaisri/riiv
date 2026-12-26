import { createRequire } from 'node:module'
import { join } from 'node:path'
import type { BrowserWindow } from 'electron'
import type { Look } from '../shared/look'

/** Keeps the red, yellow and green buttons in the middle of the header, which zoom resizes. */
export const buttonPosition = (zoom: number): { x: number; y: number } => ({
  x: Math.round((16 * zoom) / 100),
  y: Math.round((26 * zoom) / 100 - 7)
})

export function setZoom(win: BrowserWindow, zoom: number): void {
  win.webContents.setZoomFactor(zoom / 100)
  win.setWindowButtonPosition(buttonPosition(zoom))
}

type Native = { setBlur(handle: Buffer, radius: number): boolean }

/** Null when it can't be loaded. The app works without blur. */
const native = ((): Native | null => {
  try {
    return createRequire(__filename)(join(__dirname, '../native/blur.node'))
  } catch (error) {
    console.error('No window blur', error)
    return null
  }
})()

/** Blurs what shows through the window. A solid window needs none. */
export function setBlur(win: BrowserWindow, { opacity, blur }: Pick<Look, 'opacity' | 'blur'>) {
  native?.setBlur(win.getNativeWindowHandle(), opacity < 100 ? blur : 0)
}

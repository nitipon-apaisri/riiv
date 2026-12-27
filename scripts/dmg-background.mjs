// Draws the picture behind the icons in the DMG window: the two circles of the logo, in characters.
// Run it by hand after a change, with Google Chrome installed: node scripts/dmg-background.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

const WIDTH = 660
// The window is as high as the picture, title bar included, so the bottom 32 px are never seen.
const HEIGHT = 420 + 32
// One character is 6 x 10 px: JetBrains Mono at 10 px.
const COLUMNS = WIDTH / 6
const ROWS = 33

// Finder draws the icons and names in the empty centers. `dmg.contents` in electron-builder.yml has
// the same x, and y less 11, because the name hangs below the icon. Change both together.
const APP = { x: 229, y: 168, radius: 144 }
const APPLICATIONS = { x: 455, y: 186, radius: 120 }
const EMPTY = 80
const SHADES = '.:-=+*#'

function shade(circle, x, y) {
  const distance = Math.hypot(x - circle.x, y - circle.y)
  if (distance >= circle.radius) return null
  if (distance < EMPTY) return ' '
  return SHADES[Math.floor(((distance - EMPTY) / (circle.radius - EMPTY)) * SHADES.length)]
}

const layers = { app: '', applications: '', overlap: '' }
for (let row = 0; row < ROWS; row++) {
  for (let column = 0; column < COLUMNS; column++) {
    const x = (column + 0.5) * 6
    const y = (row + 0.5) * 10
    const app = shade(APP, x, y)
    const applications = shade(APPLICATIONS, x, y)
    const both = app !== null && applications !== null
    layers.app += (!both && app) || ' '
    layers.applications += (!both && applications) || ' '
    layers.overlap += both ? '&gt;' : ' '
  }
  for (const name in layers) layers[name] += '\n'
}

const font = readFileSync(
  createRequire(import.meta.url).resolve(
    '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
  )
).toString('base64')

const html = `<!doctype html>
<style>
  @font-face { font-family: Mono; src: url(data:font/woff2;base64,${font}); }
  body { margin: 0; background: #fef3e2; color: #2a1a0e; font: 10px/10px Mono; font-variant-ligatures: none; }
  pre { position: absolute; inset: 0; margin: 0; font: inherit; }
  dl { position: absolute; left: 40px; top: 346px; margin: 0; display: grid; grid-template-columns: 88px auto; row-gap: 6px; font-size: 12px; line-height: 18px; white-space: nowrap; }
  dt { color: #634833; }
  dd { margin: 0; }
</style>
<pre style="color: #e0912f">${layers.app}</pre>
<pre style="color: #d4621a">${layers.applications}</pre>
<pre>${layers.overlap}</pre>
<dl>
  <dt>install</dt><dd>Drag Mac In Time into Applications</dd>
  <dt>first open</dt><dd>macOS blocks it. System Settings &gt; Privacy &amp; Security &gt; Open Anyway</dd>
</dl>`

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [scale, file] of [
    [1, 'background.png'],
    [2, 'background@2x.png']
  ]) {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: scale
    })
    await page.setContent(html)
    await page.evaluate('document.fonts.ready')
    await page.screenshot({ path: `build/${file}` })
  }
} finally {
  await browser.close()
}

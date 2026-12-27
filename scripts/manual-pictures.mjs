// Takes the pictures of the manual and the README, in docs/manual. Run it by hand after the
// interface changes: pnpm manual:pictures
/* global document */
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron } from '@playwright/test'

const OUT = 'docs/manual'
const WIDTH = 940
const HEIGHT = 620

// Made-up statuses: every mark shows, and nothing about this Mac does.
const MISSING = ['cursor', 'docker', 'raycast', 'figma', 'craft', 'wireguard', 'steam']
const SOURCES = { clt: 'system', git: 'homebrew', datagrip: 'homebrew', numbers: 'appstore' }
const catalog = JSON.parse(readFileSync('catalog/catalog.json', 'utf8'))
const statuses = Object.fromEntries(
  catalog.map(({ id }) => [
    id,
    MISSING.includes(id)
      ? { state: 'missing' }
      : { state: 'installed', source: SOURCES[id] ?? 'manual' }
  ])
)
statuses['homebrew'] = { state: 'installed' }
statuses['jetbrains-toolbox'] = { state: 'error', error: 'The check took too long' }

/** Runs in the page. Draws the numbers that the table in the manual explains. */
function drawNumbers() {
  const box = (selector) => document.querySelector(selector).getBoundingClientRect()
  const row = (id) => box(`main li[data-glide="${id}"]`)
  const beside = ({ x, y, height }) => [x - 8, y + height / 2]
  const source = box('main li[data-glide="clt"] span[title="Apple"]')
  const [hide, git] = [box('[aria-label="Hide Git"]'), row('git')]
  const places = [
    beside(row('homebrew')),
    beside(row('cursor')),
    [source.right + 16, source.y + source.height / 2],
    beside(row('jetbrains-toolbox')),
    [hide.x - 14, git.y + git.height / 2]
  ]
  places.forEach(([x, y], index) => {
    const number = document.createElement('div')
    number.dataset.number = ''
    number.textContent = index + 1
    Object.assign(number.style, {
      position: 'fixed',
      left: `${x - 11}px`,
      top: `${y - 11}px`,
      width: '22px',
      borderRadius: '50%',
      background: '#2a1a0e',
      color: '#ffffff',
      font: '600 13px/22px Inter',
      textAlign: 'center'
    })
    document.body.append(number)
  })
}

// Its own data folder, so the real settings are neither shown nor changed.
const data = realpathSync(mkdtempSync(join(tmpdir(), 'mac-in-time-manual-')))
writeFileSync(join(data, 'settings.json'), JSON.stringify({ theme: 'light', light: 'cream' }))
mkdirSync(OUT, { recursive: true })

const app = await _electron.launch({
  args: [
    '.',
    `--user-data-dir=${data}`,
    // The same size and colors on every screen.
    '--force-device-scale-factor=2',
    '--force-color-profile=srgb'
  ],
  colorScheme: null
})
try {
  const page = await app.firstWindow()
  const button = (name) => page.getByRole('button', { name, exact: true })
  /** Until fills, fades and moving rows are done. */
  const settle = () => page.waitForTimeout(600)
  const picture = async (name, clip) => {
    await settle()
    await page.screenshot({ path: `${OUT}/${name}.png`, clip })
  }

  await page.getByRole('status').filter({ hasText: 'installed' }).waitFor()
  await app.evaluate(
    ({ BrowserWindow }, { statuses, width, height }) => {
      const [win] = BrowserWindow.getAllWindows()
      win.setContentSize(width, height)
      // A later check must not bring the real statuses back.
      const send = win.webContents.send.bind(win.webContents)
      win.webContents.send = (channel, ...args) =>
        channel === 'snapshot'
          ? send(channel, { checking: false, statuses })
          : send(channel, ...args)
      win.webContents.send('snapshot')
    },
    { statuses, width: WIDTH, height: HEIGHT }
  )
  await page.getByRole('button', { name: `Missing ${MISSING.length}`, exact: true }).waitFor()

  await page.mouse.move(5, 300)
  await picture('list')

  await page.locator('main li[data-glide="git"]').hover()
  await page.evaluate(drawNumbers)
  await picture('marks')
  await page.evaluate("document.querySelectorAll('[data-number]').forEach((n) => n.remove())")

  await button('Edit Git').click()
  // The form moves while it opens, which would shift the picture.
  await settle()
  const form = await page.getByRole('dialog').boundingBox()
  await picture('edit', {
    x: form.x - 60,
    y: form.y - 28,
    width: form.width + 120,
    height: form.height + 56
  })
  await button('Cancel').click()

  await button('Settings').click()
  await page.getByRole('tab', { name: 'Backup' }).click()
  await page.mouse.move(5, 5)
  await picture('backup', { x: 0, y: 0, width: WIDTH, height: 300 })
} finally {
  await app.close()
  rmSync(data, { recursive: true, force: true })
}

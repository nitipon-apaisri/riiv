import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  _electron,
  expect,
  test,
  type ElectronApplication,
  type Locator,
  type Page
} from '@playwright/test'
import catalog from '../catalog/catalog.json'

// Every test gets its own empty data folder, so none of them touch the real settings.
let dir: string
let app: ElectronApplication
let problems: string[]
let env: Record<string, string>

test.beforeEach(() => {
  // The real path, because the temporary folder is behind a symlink.
  dir = realpathSync(mkdtempSync(join(tmpdir(), 'riiv-e2e-')))
  problems = []
  env = {}
})
test.afterEach(async () => {
  await app.close()
  rmSync(dir, { recursive: true, force: true })
  expect(problems).toEqual([])
})

/** Not a first launch, or the guide would cover the window. */
function launch(count = catalog.length) {
  const file = join(dir, 'settings.json')
  if (!existsSync(file)) writeFileSync(file, '{}')
  return start(count)
}
async function start(count = catalog.length) {
  // Playwright pins the light theme unless told not to.
  app = await _electron.launch({
    args: ['.', `--user-data-dir=${dir}`],
    colorScheme: null,
    env: { ...(process.env as Record<string, string>), ...env }
  })
  expect(await app.evaluate(({ app }) => app.getPath('userData'))).toBe(dir)
  // Record what would open instead of opening it.
  await app.evaluate(({ shell }) => {
    const opened: string[] = []
    Object.assign(globalThis, { opened })
    shell.openExternal = async (url) => void opened.push(url)
  })
  // The same for the Dock icon.
  await app.evaluate(({ app }) => {
    const icons: unknown[] = []
    Object.assign(globalThis, { icons })
    app.dock!.setIcon = (icon) => void icons.push(icon)
  })
  const page = await app.firstWindow()
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))
  await expect(page.getByRole('listitem')).toHaveCount(count)
  return page
}
/** Rows change size while statuses come in, which can make a drag miss. */
const checked = (page: Page) =>
  expect(page.getByRole('status')).toHaveText(/installed/, { timeout: 15_000 })
const openSection = (page: Page, name: string) => page.getByRole('tab', { name }).click()
/** Opens the round button's menu and picks from it, by keyboard. */
async function fromMenu(page: Page, name: string) {
  await page.getByRole('button', { name: 'Add and more' }).press('Enter')
  await page.getByRole('button', { name, exact: true }).press('Enter')
}
/** Picks from the Mac's Help menu. */
const fromHelp = (label: string) =>
  app.evaluate(({ Menu }, label) => {
    const help = Menu.getApplicationMenu()!.items.find((item) => item.role === 'help')!
    help.submenu!.items.find((item) => item.label === label)!.click()
  }, label)
const opened = () =>
  app.evaluate(() => (globalThis as unknown as { opened: string[] }).opened.splice(0))
const icons = () => app.evaluate(() => (globalThis as unknown as { icons: string[] }).icons)

test('the list fills in, and search and tabs narrow it', async () => {
  const page = await launch()
  const rows = page.getByRole('listitem')
  await expect(page.getByRole('status')).toHaveText(/^\d+ installed, \d+ missing$/)
  await expect(rows.filter({ hasText: 'Checking' })).toHaveCount(0)

  const search = page.getByRole('searchbox', { name: 'Search my list' })
  await search.fill('ripgrep')
  await expect(rows).toHaveCount(1)
  await search.fill('no such thing')
  await expect(page.getByText('Nothing matches.')).toBeVisible()
  await search.fill('')
  await expect(rows).toHaveCount(catalog.length)

  const installed = page.getByRole('button', { name: /^Installed \d+$/ })
  await installed.click()
  await expect(rows).toHaveCount(Number((await installed.innerText()).split(' ')[1]))
})

test('a missing app is faded until it is used, and its buttons wait for that too', async () => {
  const added = {
    id: 'nowhere',
    name: 'Nowhere',
    description: 'Not on any Mac',
    category: 'essentials',
    url: '',
    detect: { binaries: ['riiv-no-such-tool'] }
  }
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({ list: { added: [added] } }))
  const page = await launch(catalog.length + 1)
  await checked(page)
  const row = page.getByRole('listitem').filter({ hasText: 'Nowhere' })
  const git = page.getByRole('listitem').filter({ hasText: 'Version control' })
  /** What is drawn of an element, with the fade of everything around it. */
  const shown = (locator: Locator) =>
    locator.evaluate((element) => {
      const view = element.ownerDocument.defaultView!
      let opacity = 1
      for (let e: typeof element | null = element; e; e = e.parentElement) {
        opacity *= Number(view.getComputedStyle(e).opacity)
      }
      return opacity
    })
  const name = row.getByText('Nowhere', { exact: true })
  const add = row.getByRole('button', { name: 'Add a link for Nowhere' })
  const word = row.getByText('Missing', { exact: true })

  await page.mouse.move(0, 0)
  await expect(row).toHaveAttribute('title', 'Not installed')
  await expect(git).not.toHaveAttribute('title')
  await expect.poll(() => shown(name)).toBe(0.6)
  await expect.poll(() => shown(git.getByText('Git', { exact: true }))).toBe(1)
  await expect.poll(() => shown(add)).toBe(0)
  await expect(word).toBeHidden()

  await row.hover()
  await expect.poll(() => shown(name)).toBe(1)
  await expect.poll(() => shown(add)).toBe(1)
  await page.mouse.move(0, 0)
  await expect.poll(() => shown(add)).toBe(0)
  await add.focus()
  await expect.poll(() => shown(name)).toBe(1)
  await expect.poll(() => shown(add)).toBe(1)
  await add.blur()

  // Increase Contrast in the Mac's settings.
  await page.emulateMedia({ contrast: 'more' })
  await expect.poll(() => shown(name)).toBe(1)
  await expect(word).toBeVisible()
})

test('the theme is remembered', async () => {
  let page = await launch()
  const theme = () => page.locator('html').getAttribute('data-theme')
  const before = await theme()
  await page.getByRole('button', { name: /^Switch to (light|dark) theme$/ }).click()
  await expect.poll(theme).not.toBe(before)
  const after = await theme()
  await app.close()

  page = await launch()
  expect(await theme()).toBe(after)

  // Following the Mac again.
  await page.getByRole('button', { name: 'Settings' }).click()
  const choice = page.getByRole('radiogroup', { name: 'Theme' })
  await expect(choice.getByRole('radio', { name: /^(Light|Dark)$/, checked: true })).toBeVisible()
  await choice.getByRole('radio', { name: 'System' }).check()
  await expect.poll(theme).toBe(before)
})

test('a link can be opened, changed, cleared, added and restored, by keyboard', async () => {
  let page = await launch()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = page.getByRole('textbox', { name: 'Link', exact: true })

  await button('Open the site for Git').press('Enter')
  expect(await opened()).toEqual(['https://git-scm.com/'])

  await button('Edit Git').press('Enter')
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  await expect(button('Use official link')).toHaveCount(0)
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'slack://open']) {
    await field.fill(bad)
    await field.press('Enter')
    await expect(page.getByRole('alert')).toHaveText(
      'Enter a web address, such as https://example.com'
    )
  }
  await field.press('Escape')
  await expect(button('Edit Git')).toBeFocused()
  await button('Open the site for Git').click()
  expect(await opened()).toEqual(['https://git-scm.com/'])

  await button('Edit Git').press('Enter')
  await field.fill('example.com/git')
  await field.press('Enter')
  await expect(button('Edit Git')).toBeFocused()
  await app.close()

  page = await launch()
  await button('Open the site for Git').click()
  expect(await opened()).toEqual(['https://example.com/git'])

  const field2 = page.getByRole('textbox', { name: 'Link', exact: true })
  await button('Edit Git').press('Enter')
  await field2.fill('')
  await field2.press('Enter')
  await expect(button('Edit Git')).toBeFocused()
  await expect(button('Open the site for Git')).toHaveCount(0)

  await button('Add a link for Git').press('Enter')
  await expect(field2).toBeFocused()
  await button('Use official link').press('Enter')
  await button('Save').press('Enter')
  // The plus that opened the form is now the button that opens the link.
  await expect(button('Open the site for Git')).toBeFocused()
  await button('Open the site for Git').click()
  expect(await opened()).toEqual(['https://git-scm.com/'])
})

test('a bad link in the saved file is refused on open', async () => {
  writeFileSync(join(dir, 'settings.json'), '{"links": {"git": "javascript:alert(1)"}}')
  const page = await launch()
  await page.getByRole('button', { name: 'Open the site for Git', exact: true }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await opened()).toEqual([])
})

test('the Help menu opens the manual', async () => {
  await launch()
  await fromHelp('RIIV Manual')
  expect(await opened()).toEqual([
    'https://github.com/nitipon-apaisri/riiv/blob/main/docs/MANUAL.md'
  ])
})

test('settings from Mac In Time, the old name, come along', async () => {
  const root = dir
  mkdirSync(join(root, 'mac-in-time'))
  writeFileSync(join(root, 'mac-in-time', 'settings.json'), '{"theme": "dark"}')
  dir = join(root, 'riiv')
  try {
    const page = await start()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await app.evaluate(({ nativeTheme }) => nativeTheme.themeSource)).toBe('dark')
    expect(await app.evaluate(({ app }) => app.name)).toBe('riiv')
  } finally {
    dir = root
  }
})

test('the guide opens on the first launch only, and from the menus, by keyboard', async () => {
  let page = await start(0)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const guide = (name: string) => page.getByRole('dialog', { name, exact: true })
  const heights: number[] = []
  // Not its box on the screen, which is off by a hair while the guide slides in.
  const height = async () =>
    heights.push(
      await page
        .getByRole('dialog')
        .evaluate((dialog) => (dialog as unknown as { offsetHeight: number }).offsetHeight)
    )
  const titles = [
    'This is your list',
    'Install what’s missing',
    'What the marks mean',
    'Before your next reset'
  ]

  for (const [index, title] of titles.entries()) {
    await expect(guide(title)).toContainText(`${index + 1} of 4`)
    if (index === 2) await expect(guide(title)).toContainText('sends nothing about your Mac')
    await height()
    await expect(button(index < 3 ? 'Next' : 'Done')).toBeFocused()
    if (index < 3) await page.keyboard.press('Enter')
  }
  expect(new Set(heights).size).toBe(1)
  await expect(button('Skip')).toHaveCount(0)
  await button('Read the full manual').press('Enter')
  expect(await opened()).toEqual([
    'https://github.com/nitipon-apaisri/riiv/blob/main/docs/MANUAL.md'
  ])
  for (const title of titles.slice(0, 3).reverse()) {
    await button('Back').press('Enter')
    await expect(guide(title)).toBeVisible()
  }
  await expect(button('Next')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await app.close()

  // Closed without a change, and still not a first launch.
  page = await start(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // The link on an empty list.
  await button('Getting started').press('Enter')
  await expect(guide(titles[0]!)).toBeVisible()
  await button('Skip').press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button('Getting started')).toBeFocused()

  // It never replaces a form that is open.
  await fromMenu(page, 'Add category')
  await page.getByRole('textbox', { name: 'Name' }).fill('Games')
  await fromHelp('Getting Started')
  await page.waitForTimeout(300)
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Games')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // With the largest zoom in the smallest window, the buttons are still in view.
  await app.evaluate(({ BrowserWindow }) => {
    const [win] = BrowserWindow.getAllWindows()
    win!.setSize(860, 560)
    win!.webContents.setZoomFactor(1.5)
  })
  await fromHelp('Getting Started')
  for (let step = 0; step < 4; step++) {
    await expect(button(step < 3 ? 'Next' : 'Done')).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // On a Mac the app and its menus stay when the window is closed.
  const next = app.waitForEvent('window')
  await page.close()
  await fromHelp('Getting Started')
  page = await next
  await expect(guide(titles[0]!)).toBeVisible()
})

test('the round button is only on the list, and the list scrolls clear of it', async () => {
  const page = await launch()
  await checked(page)
  const more = page.getByRole('button', { name: 'Add and more' })
  const main = page.getByRole('main')
  const settings = page.getByRole('button', { name: 'Settings', exact: true })
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(860, 560))
  for (const [zoom, layouts] of [
    ['100%', ['List', 'Cards', 'Icon grid', 'Table']],
    ['150%', ['List']]
  ] as const) {
    for (const layout of layouts) {
      await settings.press('Enter')
      await expect(more).toHaveCount(0)
      await openSection(page, 'Window')
      await page.getByRole('combobox', { name: 'Zoom' }).selectOption(zoom)
      await openSection(page, 'Appearance')
      await page.getByRole('radio', { name: layout, exact: true }).check({ force: true })
      await settings.press('Enter')
      await expect(more).toBeInViewport({ ratio: 1 })
      await main.evaluate((element) => element.scrollTo(0, element.scrollHeight))
      const last = (await page.getByRole('listitem').last().boundingBox())!
      const button = (await more.boundingBox())!
      expect(last.y + last.height, `${layout} ${zoom}`).toBeLessThanOrEqual(button.y)
      await more.press('Enter')
      for (const name of ['Add app', 'Add category', 'Getting started']) {
        await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
      }
      await page.keyboard.press('Escape')
    }
  }
})

test('the list has soft edges where there is more of it, and the keyboard stays clear of them', async () => {
  const page = await launch()
  await checked(page)
  const main = page.getByRole('main')
  const settings = page.getByRole('button', { name: 'Settings', exact: true })
  /** The height of the soft part at the top and at the bottom. */
  const edges = () =>
    main.evaluate((element) => {
      const style = element.ownerDocument.defaultView!.getComputedStyle(element)
      if (style.maskImage === 'none') return 'none'
      return `${style.getPropertyValue('--above')} ${style.getPropertyValue('--below')}`
    })
  const scrollTo = (part: number) =>
    main.evaluate(
      (element, part) => element.scrollTo(0, (element.scrollHeight - element.clientHeight) * part),
      part
    )
  for (const layout of ['Cards', 'Icon grid', 'Table', 'List']) {
    await settings.press('Enter')
    await expect.poll(edges).toBe('none')
    await page.getByRole('radio', { name: layout, exact: true }).check({ force: true })
    await settings.press('Enter')
    await expect.poll(edges, layout).toBe('0px 56px')
    await scrollTo(0.5)
    await expect.poll(edges, layout).toBe('56px 56px')
    await scrollTo(1)
    await expect.poll(edges, layout).toBe('56px 0px')
  }

  // Too short to scroll, after a list that was scrolled.
  await page.getByRole('searchbox').fill('version control')
  await expect.poll(edges).toBe('0px 0px')
  await page.getByRole('searchbox').fill('')
  await expect.poll(edges).toBe('0px 56px')

  await page.getByRole('button', { name: 'Hide Git', exact: true }).focus()
  for (let press = 0; press < 40; press++) {
    await page.keyboard.press('Tab')
    const clear = await main.evaluate(async (element) => {
      const view = element.ownerDocument.defaultView!
      await new Promise((done) =>
        view.requestAnimationFrame(() => view.requestAnimationFrame(done))
      )
      const style = view.getComputedStyle(element)
      const list = element.getBoundingClientRect()
      const control = element.ownerDocument.activeElement!.getBoundingClientRect()
      return Math.min(
        control.top - list.top - parseFloat(style.getPropertyValue('--above')),
        list.bottom - control.bottom - parseFloat(style.getPropertyValue('--below'))
      )
    })
    expect(clear, `after ${press + 1} presses of Tab`).toBeGreaterThanOrEqual(-1)
  }

  await page.emulateMedia({ contrast: 'more' })
  await expect.poll(edges).toBe('none')
})

test('Settings opens and closes with one button, and the list is as it was', async () => {
  const page = await launch()
  const settings = page.getByRole('button', { name: 'Settings', exact: true })
  const rows = page.getByRole('listitem')
  await page.getByRole('searchbox').fill('git')
  await page.getByRole('button', { name: /^Installed/ }).press('Enter')
  await checked(page)
  const before = await rows.allInnerTexts()
  await settings.press('Enter')
  await expect(settings).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible()
  await settings.press('Enter')
  await expect(settings).toHaveAttribute('aria-pressed', 'false')
  await expect(settings).toBeFocused()
  expect(await rows.allInnerTexts()).toEqual(before)

  // My list starts over.
  await settings.press('Enter')
  const list = page.getByRole('button', { name: 'My list', exact: true })
  await expect(list).not.toHaveAttribute('aria-current')
  await list.press('Enter')
  await expect(list).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('searchbox')).toHaveValue('')
  await expect(rows).toHaveCount(catalog.length)
})

test('a new list is empty, and the built-in apps can be added to it', async () => {
  let page = await start(0)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const empty = () => page.getByText('Your list is empty.')
  await page.keyboard.press('Escape')
  await expect(empty()).toBeVisible()
  await expect(page.getByText('Drag an app here')).toHaveCount(0)
  await button('Missing 0').press('Enter')
  await expect(empty()).toBeVisible()
  await app.close()

  // Still empty the next time. A known tool brings its own text and link.
  page = await start(0)
  await expect(empty()).toBeVisible()
  await fromMenu(page, 'Add app')
  await page.getByRole('radio', { name: 'Command-line tool' }).press('Space')
  await page.getByRole('textbox', { name: 'Command', exact: true }).fill('rg')
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('My search')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(empty()).toHaveCount(0)
  await expect(button('Getting started')).toHaveCount(0)
  await button('Open the site for My search').press('Enter')
  expect(await opened()).toEqual([catalog.find((item) => item.id === 'ripgrep')!.url])

  await button('Settings').press('Enter')
  await openSection(page, 'Backup')
  await expect(page.getByText(`Adds ${catalog.length - 1} of the author’s picks`)).toBeVisible()
  await button('Add').press('Enter')
  await expect(page.getByText('Added', { exact: true })).toBeVisible()
  await button('Close settings').press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
  await expect(button('Edit My search')).toHaveCount(1)
})

test('a browser that will not open is reported', async () => {
  const page = await launch()
  await app.evaluate(({ shell }) => {
    shell.openExternal = () => Promise.reject(new Error('no browser'))
  })
  await page.getByRole('button', { name: 'Open the site for Git', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Couldn’t open this link')
})

/** Makes both file dialogs "choose" this path. */
const choosePath = (path: string) =>
  app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: path })
  }, path)

function makeApp(path: string, bundleId: string): void {
  mkdirSync(join(path, 'Contents'), { recursive: true })
  writeFileSync(
    join(path, 'Contents/Info.plist'),
    `<?xml version="1.0"?><plist version="1.0"><dict>
     <key>CFBundleIdentifier</key><string>${bundleId}</string></dict></plist>`
  )
}
/** A made-up app outside the scanned folders, which the file dialog then "chooses". */
async function chooseApp(name: string, bundleId: string) {
  const path = join(dir, `${name}.app`)
  makeApp(path, bundleId)
  await choosePath(path)
}

test('a scan adds what stays ticked, by keyboard, and does not offer it again', async () => {
  // The real apps of this Mac are found as well.
  makeApp(join(dir, 'Applications/Notebook.app'), 'com.example.notebook')
  makeApp(join(dir, 'Applications/Sketchbook.app'), 'com.example.sketchbook')
  env = { HOME: dir }
  let page = await start(0)
  await page.keyboard.press('Escape')
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
  const tick = (name: string | RegExp) => page.getByRole('checkbox', { name, exact: true })
  const all = page.getByRole('checkbox', { name: /^(Apps|Command-line tools) / })
  const form = page.getByRole('dialog', { name: 'Scan this Mac' })

  await fromMenu(page, 'Scan this Mac')
  await expect(button('Cancel')).toBeFocused()
  await expect(tick('Notebook')).toBeChecked({ timeout: 15_000 })
  await expect(tick('RIIV')).toHaveCount(0)
  for (const box of await all.all()) await box.press('Space')
  await expect(button('Add 0')).toBeDisabled()
  await tick('Notebook').press('Space')
  await form.getByRole('combobox').selectOption('Productivity')
  await button('Add 1').press('Enter')
  await expect(form).toHaveCount(0)
  await expect(button('Add and more')).toBeFocused()
  const row = page
    .getByRole('region', { name: 'Productivity', exact: true })
    .getByRole('listitem')
    .filter({ hasText: 'Notebook' })
  await expect(row).toContainText('Added by hand', { timeout: 15_000 })
  await app.close()

  page = await start(1)
  await fromMenu(page, 'Scan this Mac')
  await expect(tick('Sketchbook')).toBeChecked({ timeout: 15_000 })
  await expect(tick('Notebook')).toHaveCount(0)
  // With the largest zoom in the smallest window, the buttons are still in view.
  await app.evaluate(({ BrowserWindow }) => {
    const [win] = BrowserWindow.getAllWindows()
    win!.setSize(860, 560)
    win!.webContents.setZoomFactor(1.5)
  })
  await expect.poll(() => page.evaluate('innerHeight')).toBeLessThan(400)
  await expect(button('Cancel')).toBeInViewport({ ratio: 1 })
  await expect(button(/^Add \d+$/)).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('apps and tools can be added, changed and deleted, by keyboard, and stay that way', async () => {
  let page = await launch()
  const CHOOSE = 'App: Choose from Applications…'
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = (name: string) => page.getByRole('textbox', { name, exact: true })
  const category = (name: string) => page.getByRole('region', { name, exact: true })

  // An app, with a problem on the way.
  await chooseApp('Notebook', 'com.example.notebook')
  await fromMenu(page, 'Add app')
  await expect(button(CHOOSE)).toBeFocused()
  await button('Add').press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Choose an app')
  await button(CHOOSE).press('Enter')
  await expect(field('Name')).toHaveValue('Notebook')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('Productivity')
  await field('Link').fill('notebook.example.com')
  await field('Link').press('Enter')
  await expect(button('Add and more')).toBeFocused()
  const notebook = category('Productivity').getByRole('listitem').filter({ hasText: 'Notebook' })
  // Waits for the check that began at launch, and then for the one that knows this app.
  await expect(notebook).toContainText('Added by hand', { timeout: 15_000 })
  await button('Open the site for Notebook').click()
  expect(await opened()).toEqual(['https://notebook.example.com/'])

  // The same one again.
  await fromMenu(page, 'Add app')
  await button(CHOOSE).press('Enter')
  await expect(field('Name')).toHaveValue('Notebook')
  await field('Name').press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Notebook is already on your list')
  await field('Name').press('Escape')

  // A tool that is on every Mac.
  await fromMenu(page, 'Add app')
  await page.getByRole('radio', { name: 'Command-line tool' }).press('Space')
  await field('Command').fill('../ls')
  await field('Name').fill('Zip')
  await field('Name').press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Enter the command’s name, such as rg')
  await field('Command').fill('zip')
  await field('Command').press('Enter')
  await expect(page.getByRole('listitem').filter({ hasText: 'Zip' })).toContainText('Apple', {
    timeout: 15_000
  })

  // Rename and move one, delete another.
  await button('Edit Git').press('Enter')
  await field('Name').fill('My Git')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('Development')
  await field('Name').press('Enter')
  await expect(category('Development').getByText('My Git')).toBeVisible()
  // The row is a new one there, and still gets the keyboard back.
  await expect(button('Edit My Git')).toBeFocused()
  await button('Edit Zip').press('Enter')
  await button('Delete…').press('Enter')
  await expect(page.getByRole('dialog')).toContainText('You added it yourself')
  await button('Cancel').press('Enter')
  await button('Edit Figma').press('Enter')
  await button('Delete…').press('Enter')
  await expect(button('Cancel')).toBeFocused()
  await expect(page.getByRole('dialog')).not.toContainText('You added it yourself')
  await button('Delete').press('Enter')
  await expect(button('Edit Figma')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('main')).toBeFocused()
  await app.close()

  page = await launch(catalog.length + 1)
  await expect(category('Development').getByText('My Git')).toBeVisible()
  await expect(category('Productivity').getByText('Notebook')).toBeVisible()
  await expect(button('Edit Zip')).toHaveCount(1)
  await expect(button('Edit Figma')).toHaveCount(0)
})

test('categories can be added, renamed and deleted, by keyboard, and stay that way', async () => {
  let page = await launch()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const name = page.getByRole('textbox', { name: 'Name' })

  await button('Add and more').press('Enter')
  await page.keyboard.press('Tab')
  await expect(button('Add app')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(button('Add app')).toHaveCount(0)
  await expect(button('Add and more')).toBeFocused()
  await fromMenu(page, 'Add category')
  await expect(name).toBeFocused()
  await name.fill('ai')
  await name.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('You already have a category called ai')
  await name.fill('Games')
  await name.press('Enter')
  await expect(button('Add and more')).toBeFocused()
  await expect(page.getByRole('region', { name: 'Games' })).toContainText('Drag an app here')

  await button('Edit the category Games').press('Enter')
  await name.fill('Play')
  await name.press('Enter')

  await button('Edit the category Browsers').press('Enter')
  await button('Delete…').press('Enter')
  const target = page.getByRole('combobox', { name: 'Move its 2 items to' })
  await expect(target).toBeFocused()
  await target.selectOption('Play')
  await button('Delete').press('Enter')
  const play = page.getByRole('region', { name: 'Play' })
  await expect(play.getByRole('listitem')).toHaveCount(2)
  await app.close()

  page = await launch()
  const headings = page.getByRole('heading', { level: 2 })
  await expect(headings.last()).toHaveText('Play')
  await expect(headings.filter({ hasText: 'Browsers' })).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Play' }).getByRole('listitem')).toHaveCount(2)
})

test('an app can be dragged to another category', async () => {
  let page = await launch()
  const category = (name: string) => page.getByRole('region', { name, exact: true })
  // Both are in view: Playwright picks up the wrong row when it has to scroll halfway.
  await checked(page)
  const git = category('Essentials').getByText('Git', { exact: true })
  await git.dragTo(category('Productivity'), { targetPosition: { x: 50, y: 10 } })
  await expect(category('Productivity').getByText('Git', { exact: true })).toBeVisible()
  await expect(category('Essentials').getByRole('listitem')).toHaveCount(2)
  await app.close()

  page = await launch()
  await expect(category('Productivity').getByText('Git', { exact: true })).toBeVisible()
})

test('a move that cannot be saved is reported', async () => {
  const page = await launch()
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('moveItem')
    ipcMain.handle('moveItem', () => Promise.reject(new Error('disk full')))
  })
  await checked(page)
  const git = page.getByRole('listitem').filter({ hasText: 'Version control' })
  const target = page.getByRole('region', { name: 'Productivity' })
  await git.dragTo(target, { targetPosition: { x: 50, y: 10 } })
  await expect(page.getByRole('alert')).toHaveText('Couldn’t move this app. Try again.')
  await expect(page.getByRole('region', { name: 'Essentials' }).getByRole('listitem')).toHaveCount(
    3
  )
})

test('moving with Tab shows a fill and never a ring', async () => {
  const page = await launch()
  /** What the focused control looks like, with and without the keyboard on it. */
  const look = () =>
    page.locator(':focus').evaluate((element) => {
      const shown = element.matches('[type=search], [type=radio], [type=checkbox]')
        ? element.parentElement!
        : element
      const read = () => {
        const { backgroundColor, filter, outlineStyle } =
          element.ownerDocument.defaultView!.getComputedStyle(shown)
        return { fill: backgroundColor + filter, ring: outlineStyle !== 'none' }
      }
      const focused = read()
      element.blur()
      const plain = read()
      element.focus()
      const name = element.ariaLabel ?? element.textContent ?? ''
      return { name, ring: focused.ring, marked: focused.fill !== plain.fill }
    })
  const walk = async (steps: number) => {
    for (let step = 0; step < steps; step++) {
      await page.keyboard.press('Tab')
      const { name, ...seen } = await look()
      expect.soft(seen, `${step}: ${name}`).toEqual({ ring: false, marked: true })
    }
  }
  await walk(12)
  await page.getByRole('button', { name: 'Add and more' }).press('Enter')
  await walk(3)
  await page.getByRole('button', { name: 'Add app' }).press('Enter')
  await walk(8)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await walk(7)
})

/** What the window really looks like, read from the window itself. */
const windowLook = async (page: Page) => ({
  zoom: await app.evaluate(({ BrowserWindow }) =>
    Math.round(BrowserWindow.getAllWindows()[0]!.webContents.getZoomFactor() * 100)
  ),
  opacity: await page.locator('body').evaluate((body) => {
    const color = body.ownerDocument.defaultView!.getComputedStyle(body).backgroundColor
    return Math.round(Number(/\/ ([\d.]+)\)/.exec(color)?.[1] ?? 1) * 100)
  })
})

test('opacity and zoom are remembered, and can be reset', async () => {
  let page = await launch()
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await openSection(page, 'Window')
  const slider = () => page.getByRole('slider', { name: 'Window opacity' })
  for (let step = 0; step < 26; step++) await slider().press('ArrowLeft')
  // The blur says when it can't be seen.
  const blur = () => page.getByRole('slider', { name: 'Window blur radius' })
  const hint = page.getByText('Lower the opacity to see the blur')
  await expect(hint).toHaveCount(0)
  await expect(blur()).toHaveValue('49')
  for (let step = 0; step < 9; step++) await blur().press('ArrowLeft')
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('125%')
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 125, opacity: 74 })

  // The search field stays clear of the window buttons in the smallest window at the largest zoom.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(860, 560))
  const search = page.getByRole('searchbox').locator('..')
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('100%')
  await expect
    .poll(async () => {
      const { x, width } = (await search.boundingBox())!
      return Math.abs(x + width / 2 - 430)
    })
    .toBeLessThan(6)
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('150%')
  await expect.poll(async () => (await search.boundingBox())!.x).toBeGreaterThan(80)
  await expect(page.getByRole('button', { name: 'Check again' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('125%')
  await app.close()

  page = await launch()
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 125, opacity: 74 })
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await openSection(page, 'Window')
  await expect(slider()).toHaveValue('74')
  await expect(blur()).toHaveValue('40')
  await page.getByRole('button', { name: 'Reset to default' }).press('Enter')
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 100, opacity: 100 })
  await expect(blur()).toHaveValue('49')
  await expect(page.getByText('Lower the opacity to see the blur')).toBeVisible()

  // Searching goes back to the list.
  await page.getByRole('searchbox').fill('ripgrep')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('the parts of Settings are reached by keyboard, also in the smallest window', async () => {
  const page = await launch()
  const tab = (name: string) => page.getByRole('tab', { name })
  const title = (name: string) => page.getByRole('heading', { name, exact: true, level: 2 })
  const close = page.getByRole('button', { name: 'Close settings' })
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await expect(title('Appearance')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(tab('Appearance')).toBeFocused()
  for (const [key, name] of [
    ['ArrowDown', 'Window'],
    ['ArrowDown', 'Backup'],
    ['ArrowDown', 'What’s new'],
    ['ArrowDown', 'Appearance'],
    ['ArrowUp', 'What’s new'],
    ['ArrowUp', 'Backup'],
    ['ArrowUp', 'Window']
  ] as const) {
    await page.keyboard.press(key)
    await expect(tab(name)).toBeFocused()
    await expect(tab(name)).toHaveAttribute('aria-selected', 'true')
    await expect(title(name)).toBeVisible()
  }

  // Beside the page when there is room, above it when there is not.
  const above = async () => {
    const [sections, content] = [
      await tab('Window').boundingBox(),
      await title('Window').boundingBox()
    ]
    return sections!.y + sections!.height <= content!.y
  }
  expect(await above()).toBe(false)
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(860, 560))
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('150%')
  await expect.poll(above).toBe(true)
  await expect(close).toBeInViewport({ ratio: 1 })
  const tooWide = () =>
    page.getByRole('main').evaluate((main) => main.scrollWidth > main.clientWidth)
  for (const name of ['Window', 'Backup', 'What’s new', 'Appearance']) {
    await openSection(page, name)
    await expect(title(name)).toBeVisible()
    expect(await tooWide(), name).toBe(false)
    await expect(tab(name)).toBeInViewport({ ratio: 1 })
  }

  await close.press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
  await expect(page.getByRole('main')).toBeFocused()
})

test('What’s new shows the changelog, and scrolls by keyboard', async () => {
  const page = await launch()
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(860, 560))
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await openSection(page, 'What’s new')
  const main = page.getByRole('main')
  const changelog = readFileSync('CHANGELOG.md', 'utf8')
  const lines = (start: string) =>
    changelog
      .split('\n')
      .filter((line) => line.startsWith(start))
      .map((line) => line.slice(start.length))
  await expect(main.getByRole('heading', { level: 3 })).toHaveText(lines('## '))
  await expect(main.getByRole('heading', { level: 4 })).toHaveText(lines('### '))
  await expect(main.getByRole('listitem')).toHaveText(lines('- '))
  await expect(main.getByText('The first release.')).toBeVisible()
  await expect(main.getByText('RELEASING.md')).toHaveCount(0)
  // The page shows only headings, paragraphs and bullets, so an entry can't use more than that.
  expect(await main.textContent()).not.toMatch(/[#`]|\*\*|\]\(/)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Close settings' })).toBeFocused()
  await page.keyboard.press('End')
  await expect(main.getByRole('listitem').last()).toBeInViewport({ ratio: 1 })
})

test('the background of each theme and the app icon are remembered, by keyboard', async () => {
  let page = await launch()
  const radio = (group: string, name: string) =>
    page.getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true })
  const theme = (name: string) =>
    page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name }).check()
  const background = () =>
    page
      .locator('body')
      .evaluate((body) => body.ownerDocument.defaultView!.getComputedStyle(body).backgroundColor)

  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  const group = (name: string) => page.getByRole('radiogroup', { name })
  // System can use both backgrounds. Their previews keep their own colors, whichever theme is on.
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'graphite')
  const previews = () =>
    page
      .locator('[aria-label$=background] [data-tone], [aria-label$=background] [data-tone] *')
      .evaluateAll((parts) =>
        parts.map((part) => part.ownerDocument.defaultView!.getComputedStyle(part).backgroundColor)
      )
  const inDark = await previews()
  await expect(group('Light background')).toBeVisible()
  await expect(group('Dark background')).toBeVisible()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'cream')
  expect(await previews()).toEqual(inDark)
  await page.emulateMedia({ colorScheme: null })

  // Light and Dark only show their own.
  await theme('Dark')
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'graphite')
  await expect(group('Light background')).toHaveCount(0)
  const graphite = await background()
  await radio('Dark background', 'Graphite').press('ArrowRight')
  await expect(radio('Dark background', 'Charcoal')).toBeChecked()
  await expect.poll(background).not.toBe(graphite)
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'charcoal')
  await theme('Light')
  await expect(group('Dark background')).toHaveCount(0)
  await radio('Light background', 'Cream').press('ArrowRight')
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'white')

  await radio('App icon', 'Cream').press('ArrowLeft')
  await expect(radio('App icon', 'Two squares')).toBeChecked()
  // Its circle is only drawn with Increase Contrast.
  const circle = async () => (await radio('App icon', 'Two squares').boundingBox())!.width
  expect(await circle()).toBeLessThan(2)
  await page.emulateMedia({ contrast: 'more' })
  expect(await circle()).toBeGreaterThan(10)
  await page.emulateMedia({ contrast: null })
  await expect.poll(icons).toEqual([expect.stringMatching(/two-squares.*\.png$/)])
  await app.close()

  page = await launch()
  await expect(page.locator('html')).toHaveAttribute('data-tone', 'white')
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await expect(radio('Light background', 'White')).toBeChecked()
  await theme('Dark')
  await expect(radio('Dark background', 'Charcoal')).toBeChecked()
  await expect(radio('App icon', 'Two squares')).toBeChecked()
})

test('the source badge and the status mark can be hidden, by keyboard, and stay that way', async () => {
  let page = await launch()
  const git = () => page.getByRole('listitem').filter({ hasText: 'Version control' })
  const badge = () => git().locator('[title="Apple"], [title="Homebrew"], [title="Added by hand"]')
  const mark = () => git().getByTitle('Installed', { exact: true })
  const logo = () => git().locator('[class*="mask:"]')
  const box = (name: string) => page.getByRole('switch', { name, exact: true })
  await checked(page)
  for (const part of [badge(), mark(), logo()]) await expect(part).toHaveCount(1)

  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  // The preview follows at once, and can't be reached.
  const sample = page.locator('[data-preview] li').first()
  await expect(sample.getByTitle('Installed', { exact: true })).toHaveCount(1)
  await expect(page.locator('[data-preview]')).toHaveAttribute('inert')
  const badges = page.locator('[data-preview] [class*="h-4.5"][title]')
  await expect(badges).not.toHaveCount(0)
  await box('Source badge').press('Space')
  await expect(badges).toHaveCount(0)
  await page.getByRole('button', { name: 'Close settings' }).press('Enter')
  await expect(badge()).toHaveCount(0)
  await expect(mark()).toHaveCount(1)

  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await box('Status on the logo').press('Space')
  await expect(sample.getByTitle('Installed', { exact: true })).toHaveCount(0)
  await app.close()

  page = await launch()
  await checked(page)
  for (const part of [badge(), mark(), logo()]) await expect(part).toHaveCount(0)
  // Screen readers still get both.
  await expect(git()).toContainText(/Installed.*Git.*(Apple|Homebrew|Added by hand)/)
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
  await expect(box('Source badge')).not.toBeChecked()
  await expect(box('Status on the logo')).not.toBeChecked()
})

test('an exported list comes back on a Mac without any settings', async () => {
  const file = join(dir, 'My list.json')
  let page = await launch()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Edit Git').press('Enter')
  await page.getByRole('textbox', { name: 'Name' }).fill('My Git')
  await page.getByRole('textbox', { name: 'Link' }).fill('example.com/git')
  await button('Save').press('Enter')
  await button('Edit Homebrew').press('Enter')
  await button('Delete…').press('Enter')
  await button('Delete').press('Enter')
  await button('Settings').press('Enter')
  // As the mouse does: the radio button itself is not drawn.
  await page.getByText('Amber', { exact: true }).click()
  await openSection(page, 'Window')
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('110%')
  await openSection(page, 'Backup')
  await choosePath(file)
  await button('Export').press('Enter')
  // One app, and a whole category but for one.
  const tick = (name: string | RegExp) => page.getByRole('checkbox', { name })
  await tick('Raycast').press('Space')
  await tick(/^Browsers 2\/2$/).press('Space')
  await tick('Brave').press('Space')
  await expect(tick(/^Browsers 1\/2$/)).toBeChecked({ indeterminate: true })
  await expect(page.getByText('2 left out')).toBeVisible()
  await button(`Export ${catalog.length - 3}`).press('Enter')
  await expect(page.getByText('Saved as My list.json')).toBeVisible()
  // The choice is remembered, and nothing has left the list itself.
  await button('Export').press('Enter')
  await expect(tick('Raycast')).not.toBeChecked()
  await button('Cancel').press('Enter')
  await button('Close settings').press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length - 1)
  await app.close()

  // The reset.
  rmSync(join(dir, 'settings.json'))
  page = await start(0)
  await button('Import').press('Enter')
  await expect(button('Cancel')).toBeFocused()

  // Files that are refused change nothing.
  const bad = join(dir, 'bad.json')
  const good = readFileSync(file, 'utf8')
  const settings = () => readFileSync(join(dir, 'settings.json'), 'utf8')
  const before = settings()
  for (const text of ['{"links":', '{}', good.replace('https://example.com/git', 'javascript:x')]) {
    writeFileSync(bad, text)
    await choosePath(bad)
    await button('Choose a file…').press('Enter')
    await expect(page.getByRole('alert')).toContainText('isn’t a list exported')
  }
  expect(settings()).toBe(before)

  await choosePath(file)
  await button('Choose a file…').press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 110, opacity: 100 })
  expect(await icons()).toEqual([expect.stringMatching(/amber.*\.png$/)])
  // Again, from Settings.
  await button('Settings').press('Enter')
  await openSection(page, 'Backup')
  await button('Import').press('Enter')
  await button('Choose a file…').press('Enter')
  await expect(page.getByText('Imported your list')).toBeVisible()
  await expect(page.getByText('Adds 3 of the author’s picks')).toBeVisible()
  await openSection(page, 'Appearance')
  await expect(page.getByRole('radio', { name: 'Amber' })).toBeChecked()
  await button('Close settings').press('Enter')
  for (const name of ['Homebrew', 'Raycast', 'Google Chrome']) {
    await expect(button(`Edit ${name}`)).toHaveCount(0)
  }
  await button('Open the site for My Git').press('Enter')
  expect(await opened()).toEqual(['https://example.com/git'])

  // Homebrew can't be added by hand, so this is its only way back.
  await button('Settings').press('Enter')
  await openSection(page, 'Backup')
  await button('Add').press('Enter')
  await expect(button('Add')).toHaveCount(0)
  await expect(page.getByRole('main')).toBeFocused()
  await button('Close settings').press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
})

/** Notes the length of everything that moves from here on, except the endless "checking" spin. */
const watchMotion = (page: Page) =>
  page.locator('html').evaluate((html) => {
    const view = html.ownerDocument.defaultView!
    const seen: number[] = []
    Object.assign(view, { seen })
    const look = () => {
      for (const animation of html.ownerDocument.getAnimations()) {
        const { duration, iterations } = animation.effect!.getComputedTiming()
        // The soft edges follow the scroll position, not the clock.
        const isTimed = animation.timeline === html.ownerDocument.timeline
        if (isTimed && iterations !== Infinity) seen.push(Number(duration))
      }
      view.requestAnimationFrame(look)
    }
    look()
  })
const motion = (page: Page) =>
  page
    .locator('html')
    .evaluate((html) =>
      (html.ownerDocument.defaultView as unknown as { seen: number[] }).seen.splice(0)
    )

test('changes move, briefly, and not at all with Reduce Motion', async () => {
  const page = await launch()
  await checked(page)
  // Off the list, where the Mac's own pointer may rest: what it points at fades in.
  await page.mouse.move(5, 300)
  await watchMotion(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const steps: Record<string, () => Promise<void>> = {
    'opening a form': () => button('Edit Git').press('Enter'),
    'moving an app': async () => {
      await page.getByRole('combobox', { name: 'Category' }).selectOption('AI')
      await page.waitForTimeout(300)
      await motion(page)
      await button('Save').press('Enter')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    },
    'moving it back': async () => {
      await button('Edit Git').press('Enter')
      await page.getByRole('combobox', { name: 'Category' }).selectOption('Essentials')
      await button('Save').press('Enter')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    },
    'the round button': () => button('Add and more').press('Enter'),
    'closing its menu': async () => {
      await page.keyboard.press('Escape')
      await expect(button('Add app')).toHaveCount(0)
    },
    settings: () => button('Settings').press('Enter'),
    'another tab': () => page.getByRole('button', { name: /^Installed/ }).press('Enter')
  }
  for (const [name, step] of Object.entries(steps)) {
    await step()
    await page.waitForTimeout(300)
    const seen = await motion(page)
    expect(seen.length, name).toBeGreaterThan(0)
    expect(Math.max(...seen), name).toBeLessThanOrEqual(200)
  }

  // Typing shows its results at once.
  await button('Settings').press('Enter')
  await page.waitForTimeout(300)
  await motion(page)
  await page.getByRole('searchbox').fill('git')
  await page.waitForTimeout(300)
  expect(await motion(page)).toEqual([])
  await page.getByRole('searchbox').fill('')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(300)
  await motion(page)
  for (const [name, step] of Object.entries(steps)) {
    await step()
    await page.waitForTimeout(100)
    expect(await motion(page), name).toEqual([])
  }
})

test('a change while rows still slide does not freeze the list', async () => {
  const page = await launch()
  await checked(page)
  const sort = page.getByRole('combobox', { name: 'Sort' })
  const [sliding, took] = await sort.evaluate(async (select) => {
    const pick = (value: string) => {
      Object.assign(select, { value })
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    pick('name')
    await new Promise((done) => setTimeout(done, 60))
    const sliding = select.ownerDocument.getAnimations().length
    const start = performance.now()
    pick('mine')
    return [sliding, performance.now() - start] as const
  })
  expect(sliding).toBeGreaterThan(20)
  // It was 800 ms when every row was restyled by itself, and is 40 ms.
  expect(took).toBeLessThan(300)
})

test('apps can be put in another order, by dragging and by keyboard', async () => {
  let page = await launch()
  await checked(page)
  const rows = (name: string) =>
    page
      .getByRole('region', { name, exact: true })
      .getByRole('listitem')
      .evaluateAll((all) => all.map((row) => row.dataset['glide']))
  const row = (text: string) => page.getByRole('listitem').filter({ hasText: text })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  expect(await rows('Essentials')).toEqual(['homebrew', 'clt', 'git'])

  // Onto the upper half of the first row, then onto the lower half of the last one.
  const git = row('Version control')
  const homebrew = row('Package manager for the Mac')
  await git.dragTo(homebrew, { targetPosition: { x: 100, y: 8 } })
  await expect.poll(() => rows('Essentials')).toEqual(['git', 'homebrew', 'clt'])
  await homebrew.dragTo(row('Compilers and headers'), { targetPosition: { x: 100, y: 40 } })
  await expect.poll(() => rows('Essentials')).toEqual(['git', 'clt', 'homebrew'])

  // Straight to a place in another category.
  await git.dragTo(row('Screenshots with notes'), { targetPosition: { x: 100, y: 8 } })
  await expect
    .poll(async () => (await rows('Productivity')).slice(0, 3))
    .toEqual(['raycast', 'git', 'shottr'])

  // The keyboard stays on the row, and stops at the end.
  await button('Edit Git').press('Alt+ArrowUp')
  await expect.poll(async () => (await rows('Productivity'))[0]).toBe('git')
  await expect(button('Edit Git')).toBeFocused()
  await expect(page.getByText('Git is now 1 of 15 in Productivity')).toBeAttached()
  await page.keyboard.press('Alt+ArrowUp')
  await page.keyboard.press('Alt+ArrowDown')
  await expect
    .poll(async () => (await rows('Productivity')).slice(0, 2))
    .toEqual(['raycast', 'git'])
  await expect(button('Edit Git')).toBeFocused()
  await app.close()

  page = await launch()
  expect(await rows('Essentials')).toEqual(['clt', 'homebrew'])
  expect((await rows('Productivity')).slice(0, 3)).toEqual(['raycast', 'git', 'shottr'])
})

test('apps can be hidden and shown again, by keyboard, and stay that way', async () => {
  let page = await launch()
  await checked(page)
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
  const category = (name: string) => page.getByRole('region', { name, exact: true })
  await expect(category('Hidden')).toHaveCount(0)

  // The keyboard goes on to the next row, so more can be hidden.
  await button('Hide Brave').press('Enter')
  await expect(button('Hide Google Chrome')).toBeFocused()
  await expect(page.getByText('Brave is hidden')).toBeAttached()
  await button('Hide Google Chrome').press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(category('Browsers')).toHaveCount(0)
  await button('Hide Git').click()
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length - 3)
  await expect(button(`All ${catalog.length - 3}`)).toBeVisible()
  await app.close()

  page = await launch(catalog.length - 3)
  await checked(page)
  await expect(button('Hidden 3')).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('searchbox').fill('version control')
  await expect(category('Hidden').getByRole('listitem')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')
  await button('Hidden 3').press('Enter')
  await button('Show Brave').press('Enter')
  await expect(button('Show Google Chrome')).toBeFocused()
  await expect(category('Browsers').getByText('Brave', { exact: true })).toBeVisible()
  await button('Show Google Chrome').press('Enter')
  await button('Show Git').press('Enter')
  await expect(category('Hidden')).toHaveCount(0)
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)

  // Also in the form of their category, which keeps a name that isn't saved yet.
  await button('Hide Homebrew').press('Enter')
  await button('Hide Git').press('Enter')
  await button('Edit the category Essentials').press('Enter')
  const name = page.getByRole('textbox', { name: 'Name' })
  await name.fill('Basics')
  await button('Show Homebrew').press('Enter')
  await expect(button('Show Git')).toBeFocused()
  await button('Show Git').press('Enter')
  await expect(name).toBeFocused()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(0)
  await name.press('Enter')
  await expect(category('Basics').getByRole('listitem')).toHaveCount(3)

  await button('Hide Homebrew').press('Enter')
  await button('Hide Git').press('Enter')
  await button('Edit the category Basics').press('Enter')
  await button('Show all').press('Enter')
  await expect(name).toBeFocused()
  await button('Cancel').press('Enter')
  await expect(category('Basics').getByRole('listitem')).toHaveCount(3)
})

test('sorting is remembered, and leaves the own order alone', async () => {
  let page = await launch()
  await checked(page)
  const rows = (name: string) =>
    page
      .getByRole('region', { name, exact: true })
      .getByRole('listitem')
      .evaluateAll((all) => all.map((row) => row.dataset['glide']))
  const sort = page.getByRole('combobox', { name: 'Sort' })
  await sort.selectOption('Name')
  await expect.poll(() => rows('Essentials')).toEqual(['clt', 'git', 'homebrew'])
  await app.close()

  page = await launch()
  await checked(page)
  expect(await rows('Essentials')).toEqual(['clt', 'git', 'homebrew'])
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Edit Homebrew').press('Alt+ArrowUp')

  // A drag changes the category, and the order decides the place.
  const git = page.getByRole('listitem').filter({ hasText: 'Version control' })
  const raycast = page.getByRole('listitem').filter({ hasText: 'Launcher and shortcuts' })
  await git.dragTo(raycast, { targetPosition: { x: 100, y: 8 } })
  await expect.poll(async () => (await rows('Productivity')).includes('git')).toBe(true)
  await page.getByRole('combobox', { name: 'Sort' }).selectOption('Sequence')
  await expect.poll(() => rows('Essentials')).toEqual(['homebrew', 'clt'])
  expect((await rows('Productivity')).at(0)).toBe('raycast')
  expect((await rows('Productivity')).at(-1)).toBe('git')
})

test('categories can be put in another order, by dragging and by keyboard', async () => {
  let page = await launch()
  await checked(page)
  const labels = async () =>
    (await page.getByRole('heading', { level: 2 }).allInnerTexts()).slice(0, 3)
  const heading = (name: string) => page.getByRole('heading', { name, exact: true })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  expect(await labels()).toEqual(['Essentials', 'Development', 'AI'])

  const essentials = page.getByRole('region', { name: 'Essentials' })
  await heading('Productivity').dragTo(essentials, { targetPosition: { x: 100, y: 20 } })
  await expect.poll(labels).toEqual(['Productivity', 'Essentials', 'Development'])

  const pencil = button('Edit the category Productivity')
  await pencil.press('Alt+ArrowUp')
  await pencil.press('Alt+ArrowDown')
  await expect.poll(labels).toEqual(['Essentials', 'Productivity', 'Development'])
  await expect(pencil).toBeFocused()
  await expect(page.getByText('Productivity is now 2 of 7 categories')).toBeAttached()
  await app.close()

  page = await launch()
  expect(await labels()).toEqual(['Essentials', 'Productivity', 'Development'])
})

test('the layout is chosen by keyboard, previewed at once, and remembered', async () => {
  let page = await launch()
  await checked(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const layout = (name: string) => page.getByRole('radio', { name, exact: true })
  const box = (name: string) => page.getByRole('switch', { name, exact: true })
  const preview = () => page.locator('[data-preview] li').first()
  const height = async () => (await preview().boundingBox())!.height
  /** The preview keeps its height, so nothing below it moves. */
  const steady = async () =>
    expect((await page.locator('[data-preview]').boundingBox())!.height).toBeCloseTo(268)

  await button('Settings').press('Enter')
  await expect(layout('List')).toBeChecked()
  await steady()
  const inList = await height()
  await layout('List').press('ArrowRight')
  await expect(layout('Cards')).toBeChecked()
  await steady()
  expect(await height()).toBeGreaterThan(inList)
  await expect(preview().locator('[class*="h-4.5"][title]')).toBeVisible()

  await page.keyboard.press('ArrowRight')
  await expect(layout('Icon grid')).toBeChecked()
  await steady()
  await expect(box('Source badge')).toBeDisabled()
  await expect(box('Status on the logo')).toBeEnabled()

  await page.keyboard.press('ArrowRight')
  await expect(layout('Table')).toBeChecked()
  await steady()
  expect(await height()).toBeLessThan(inList)
  await expect(preview().getByTitle('Installed', { exact: true })).toBeVisible()
  await expect(box('Source badge')).toBeEnabled()
  await expect(box('Status on the logo')).toBeDisabled()
  await app.close()

  page = await launch()
  await checked(page)
  const git = page.getByRole('listitem').filter({ hasText: 'Version control' })
  await expect(git.getByTitle('Installed', { exact: true })).toBeVisible()
  await expect(git).toContainText('Installed')
  // The columns line up across categories.
  const starts = await page
    .getByTitle('Installed', { exact: true })
    .evaluateAll((all) => all.map((cell) => cell.getBoundingClientRect().x))
  expect(new Set(starts.filter((x) => x > 200)).size).toBe(1)
})

for (const layout of ['cards', 'icon-grid', 'table']) {
  test(`apps can be moved, hidden and reached by keyboard in the layout ${layout}`, async () => {
    writeFileSync(join(dir, 'settings.json'), JSON.stringify({ layout }))
    const page = await launch()
    await checked(page)
    const rows = (name: string) =>
      page
        .getByRole('region', { name, exact: true })
        .getByRole('listitem')
        .evaluateAll((all) => all.map((row) => row.dataset['glide']))
    const row = (id: string) => page.locator(`li[data-glide="${id}"]`)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    /** A point in the first or last part of a row, in the direction that the rows go. */
    const part = async (id: string, share: number) => {
      const { width, height } = (await row(id).boundingBox())!
      return layout === 'table'
        ? { x: 100, y: height * share }
        : { x: width * share, y: height / 2 }
    }
    expect(await rows('Essentials')).toEqual(['homebrew', 'clt', 'git'])

    await row('git').dragTo(row('homebrew'), { targetPosition: await part('homebrew', 0.2) })
    await expect.poll(() => rows('Essentials')).toEqual(['git', 'homebrew', 'clt'])
    await row('homebrew').dragTo(row('clt'), { targetPosition: await part('clt', 0.8) })
    await expect.poll(() => rows('Essentials')).toEqual(['git', 'clt', 'homebrew'])
    // To a category that is in view, because a scroll in mid-drag makes Playwright take another row.
    await row('git').dragTo(row('cursor'), { targetPosition: await part('cursor', 0.2) })
    await expect
      .poll(async () => (await rows('Development')).slice(0, 3))
      .toEqual(['vscode', 'git', 'cursor'])

    const [back, on] = layout === 'table' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    // The icon grid has one button, which opens a menu with the others.
    const main = button(layout === 'icon-grid' ? 'More for Git' : 'Edit Git')
    await main.press(`Alt+${back}`)
    await expect.poll(async () => (await rows('Development'))[0]).toBe('git')
    await expect(main).toBeFocused()
    await page.keyboard.press(`Alt+${on}`)
    await expect.poll(async () => (await rows('Development'))[1]).toBe('git')

    // All buttons show once one of them has the keyboard.
    const order = ['Hide Git', 'Edit Git', 'Open the site for Git']
    if (layout === 'icon-grid') {
      order.reverse()
      await main.press('Enter')
    } else await button('Hide Git').focus()
    for (const name of order) {
      if (layout === 'icon-grid' || name !== order[0]) await page.keyboard.press('Tab')
      await expect(button(name)).toBeFocused()
    }
    await expect(main.locator('..')).toHaveCSS('opacity', '1')
    await button('Hide Git').press('Enter')
    await expect(row('git')).toHaveCount(0)
    // The next app has the keyboard.
    await expect(row('cursor').locator('[data-hide]')).toBeFocused()
    await button('Hidden 1').press('Enter')
    await button('Show Git').press('Enter')
    await expect.poll(async () => (await rows('Development'))[1]).toBe('git')
  })
}

test('in the icon grid the name stays, and the menu opens, fits and closes', async () => {
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({ layout: 'icon-grid' }))
  const page = await launch()
  await checked(page)
  const git = page.locator('li[data-glide="git"]')
  const more = page.getByRole('button', { name: 'More for Git', exact: true })
  const edit = page.getByRole('button', { name: 'Edit Git', exact: true })

  await git.hover()
  await expect(more.locator('..')).toHaveCSS('opacity', '1')
  await expect(git.getByText('Git', { exact: true }).locator('..')).toHaveCSS('opacity', '1')
  await expect(edit).toBeHidden()

  await more.click()
  const button = (await more.boundingBox())!
  const menu = (await edit.locator('..').boundingBox())!
  expect(menu.x).toBeCloseTo(button.x, 0)
  expect(menu.y).toBeCloseTo(button.y + button.height + 4, 0)
  await page.keyboard.press('Escape')
  await expect(edit).toBeHidden()
  await expect(more).toBeFocused()

  await more.click()
  await page.getByRole('progressbar').first().click()
  await expect(edit).toBeHidden()

  await more.click()
  await edit.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(edit).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(more).toBeFocused()

  await more.click()
  await page.getByRole('button', { name: 'Open the site for Git', exact: true }).click()
  await expect.poll(opened).toEqual(['https://git-scm.com/'])
  await expect(edit).toBeHidden()

  // The app nearest to each edge of the window.
  const { width, height } = (await page.locator('html').boundingBox())!
  await page.locator('main li').last().scrollIntoViewIfNeeded()
  const places = await page.locator('main li').evaluateAll((all) =>
    all.map((row) => {
      const { right, bottom } = row.getBoundingClientRect()
      return { id: row.dataset['glide']!, right, bottom }
    })
  )
  const inside = places.filter(({ bottom }) => bottom > 100 && bottom <= height)
  const far = (edge: 'right' | 'bottom') =>
    inside.reduce((best, place) => (place[edge] > best[edge] ? place : best)).id
  for (const id of [far('right'), far('bottom')]) {
    const row = page.locator(`li[data-glide="${id}"]`)
    await row.hover()
    await row.locator('[data-hide]').click()
    const box = (await row.locator('[popover]').boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y + box.height).toBeLessThanOrEqual(height)
    await page.keyboard.press('Escape')
  }
})

test('categories can be folded, by keyboard, and stay that way', async () => {
  let page = await launch()
  await checked(page)
  const category = (name: string) => page.getByRole('region', { name, exact: true })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const rows = (name: string) => category(name).getByRole('listitem')
  const count = await rows('Development').count()

  await button('Development').press('Enter')
  await expect(button('Development')).toHaveAttribute('aria-expanded', 'false')
  await expect(button('Development')).toBeFocused()
  await expect(rows('Development')).toHaveCount(0)
  await expect(category('Development').getByRole('progressbar')).toBeVisible()
  await expect(rows('Essentials')).toHaveCount(3)

  // It takes an app without opening.
  await page.waitForTimeout(300)
  const git = category('Essentials').getByText('Git', { exact: true })
  await git.dragTo(category('Development'), { targetPosition: { x: 100, y: 20 } })
  await expect(rows('Essentials')).toHaveCount(2)
  await expect(rows('Development')).toHaveCount(0)
  await expect(category('Development')).toContainText(`/${count + 1}`)
  await app.close()

  page = await launch(catalog.length - count - 1)
  await expect(button('Development')).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('button', { name: /^Installed/ }).click()
  await expect(rows('Development')).toHaveCount(0)
  await page.getByRole('button', { name: /^All/ }).click()

  // A search opens it, and the arrow waits until the search is cleared.
  await page.getByRole('searchbox').fill('version control')
  await expect(rows('Development')).toHaveCount(1)
  await button('Development').press('Enter')
  await expect(rows('Development')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')
  await expect(rows('Development')).toHaveCount(0)

  await button('Development').press('Space')
  await expect(rows('Development')).toHaveCount(count + 1)
  await expect(rows('Development').last()).toContainText('Git')
})

test('the progress lines match, whatever the name and the count of a category', async () => {
  const added = {
    id: 'here',
    name: 'Here',
    description: '',
    category: 'long',
    url: '',
    detect: { binaries: ['which'] }
  }
  const categories = [{ id: 'long', label: 'A category with quite a long name' }]
  writeFileSync(
    join(dir, 'settings.json'),
    JSON.stringify({ list: { added: [added], categories } })
  )
  const page = await launch(catalog.length + 1)
  await checked(page)
  const bars = await page.getByRole('progressbar').evaluateAll((all) =>
    all.map((bar) => {
      const { x, width } = bar.getBoundingClientRect()
      return { x, width }
    })
  )
  expect(new Set(bars.map((bar) => bar.x)).size).toBe(2) // columns
  expect(new Set(bars.map((bar) => bar.width)).size).toBe(1)
})

test('the line of a category is amber until all of it is installed', async () => {
  const tool = (id: string, command: string) => ({
    id,
    name: id,
    description: '',
    category: id,
    url: '',
    detect: { binaries: [command] }
  })
  const added = [tool('finished', 'which'), tool('unfinished', 'riiv-no-such-command')]
  const categories = added.map(({ id }) => ({ id, label: id }))
  writeFileSync(
    join(dir, 'settings.json'),
    JSON.stringify({ theme: 'dark', list: { added, categories } })
  )
  const page = await launch(catalog.length + 2)
  await checked(page)
  const line = (name: string) =>
    page.getByRole('progressbar', { name: `${name} installed`, exact: true })
  const amber = 'rgb(244, 174, 82)'
  await expect(line('unfinished')).toHaveCSS('color', amber)
  await expect(line('finished')).not.toHaveCSS('color', amber)
})

test('small categories sit side by side in the icon grid, and can be moved past each other', async () => {
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({ layout: 'icon-grid' }))
  const page = await launch()
  await checked(page)
  const heading = (name: string) =>
    page.getByRole('region', { name, exact: true }).locator('header')
  const labels = () => page.locator('main h2').allTextContents()
  const [essentials, development] = (await labels()) as [string, string]
  const third = (await labels())[2]!
  const fourth = (await labels())[3]!
  expect((await heading(third).boundingBox())!.y).toBe((await heading(fourth).boundingBox())!.y)

  await page.getByRole('button', { name: `Edit the category ${fourth}` }).press('Alt+ArrowLeft')
  await expect
    .poll(async () => (await labels()).slice(0, 4))
    .toEqual([essentials, development, fourth, third])
  await page.waitForTimeout(300)
  await heading(third).dragTo(heading(fourth), { targetPosition: { x: 10, y: 8 } })
  await expect
    .poll(async () => (await labels()).slice(0, 4))
    .toEqual([essentials, development, third, fourth])
})

/** Gives the shell setup files of its own, so yours are neither read nor changed. */
function setUpShell(): void {
  const bin = join(dir, 'bin')
  mkdirSync(bin)
  writeFileSync(join(dir, '.zshrc'), `PROMPT='ready> '\nunset HISTFILE\nPATH="${bin}:$PATH"\n`)
  env = { SHELL: '/bin/zsh', ZDOTDIR: dir }
}
const terminalOf = (page: Page) => page.getByRole('region', { name: 'Terminal' })
const linesOf = (page: Page) => page.locator('.xterm-rows')
async function openTerminal(page: Page) {
  await page.getByRole('button', { name: 'Terminal', exact: true }).press('Enter')
  await expect(linesOf(page)).toContainText('ready>')
}
async function enter(page: Page, command: string) {
  await page.keyboard.type(command)
  await page.keyboard.press('Enter')
}
/** The name of the terminal's item in the View menu. */
const menuItem = () =>
  app.evaluate(({ Menu }) => {
    const view = Menu.getApplicationMenu()!.items.find((item) => item.label === 'View')!
    return view.submenu!.items[0]!.label
  })
/** Answers the question about a running command, instead of showing it. */
const answer = (label: string) =>
  app.evaluate(({ dialog }, label) => {
    const asked: string[] = []
    Object.assign(globalThis, { asked })
    dialog.showMessageBox = (async (_win: unknown, options: Electron.MessageBoxOptions) => {
      asked.push(options.detail!)
      return { response: options.buttons!.indexOf(label), checkboxChecked: false }
    }) as typeof dialog.showMessageBox
  }, label)
const asked = () => app.evaluate(() => (globalThis as unknown as { asked: string[] }).asked)

test('a tool turns to installed when the command that installs it ends', async () => {
  setUpShell()
  const added = {
    id: 'made-up',
    name: 'Made up',
    description: '',
    category: 'essentials',
    url: '',
    detect: { binaries: ['riiv-made-up'] }
  }
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({ list: { added: [added] } }))
  const page = await launch(catalog.length + 1)
  await checked(page)
  const row = page.getByRole('listitem').filter({ hasText: 'Made up' })
  await expect(row).toContainText('Missing')
  await openTerminal(page)
  // A script that zsh runs has the shell's own name. It is quiet for longer than the app waits.
  const script = join(dir, 'install.sh')
  writeFileSync(
    script,
    `sleep 1.5; printf '#!/bin/sh' > "${dir}/bin/riiv-made-up"; chmod +x "${dir}/bin/riiv-made-up"\n`
  )
  await enter(page, `zsh ${script}`)
  await expect(row).toContainText('Installed')
})

test('the terminal hides without ending, and starts again after it ended', async () => {
  setUpShell()
  const page = await launch()
  await checked(page)
  const button = page.getByRole('button', { name: 'Terminal', exact: true })
  const lines = linesOf(page)
  expect(await menuItem()).toBe('Show Terminal')
  await openTerminal(page)
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(menuItem).toBe('Hide Terminal')
  await enter(page, 'word=kept')

  // From inside, where Tab belongs to the shell.
  await page.keyboard.press('Control+Backquote')
  await expect(terminalOf(page)).toBeHidden()
  await expect(button).toBeFocused()
  await expect.poll(menuItem).toBe('Show Terminal')
  await page.keyboard.press('Control+Backquote')
  await enter(page, 'echo "it is $word"')
  await expect(lines).toContainText('it is kept')
  await enter(page, 'clear')
  await expect(lines).not.toContainText('kept')

  await page.getByRole('button', { name: 'Hide terminal' }).click()
  await expect(terminalOf(page)).toBeHidden()
  await expect(button).toBeFocused()
  // Not behind a form.
  await fromMenu(page, 'Add category')
  await page.keyboard.press('Control+Backquote')
  await expect(terminalOf(page)).toBeHidden()
  await page.keyboard.press('Escape')

  await button.press('Enter')
  await enter(page, 'exit')
  await expect(terminalOf(page).getByRole('status')).toHaveText('Session ended')
  const restart = page.getByRole('button', { name: 'Restart' })
  await expect(restart).toBeFocused()
  await restart.press('Enter')
  await expect(restart).toHaveCount(0)
  await expect(lines).toContainText('ready>')
  await enter(page, 'echo "word: [$word]"')
  await expect(lines).toContainText('word: []')
})

test('text that is typed or pasted reaches the shell whole', async () => {
  setUpShell()
  const page = await launch()
  await openTerminal(page)
  await enter(page, 'echo typed ภาษาไทย é')
  await expect(linesOf(page)).toContainText(/^.*typed ภาษาไทย é.*typed ภาษาไทย é/s)

  const long = 'aé ไทย '.repeat(5000)
  await enter(page, `cat > "${dir}/pasted"`)
  await page.locator('.xterm-helper-textarea').evaluate(
    (area, text) => {
      const view = area.ownerDocument.defaultView as unknown as {
        DataTransfer: new () => { setData(type: string, data: string): void }
        ClipboardEvent: new (type: string, init: object) => Event
      }
      const clipboardData = new view.DataTransfer()
      clipboardData.setData('text/plain', text)
      area.dispatchEvent(new view.ClipboardEvent('paste', { clipboardData, bubbles: true }))
    },
    long.match(/.{1,70}/gs)!.join('\n') + '\n'
  )
  await page.keyboard.press('Control+KeyD')
  await expect.poll(() => readFileSync(join(dir, 'pasted'), 'utf8').replaceAll('\n', '')).toBe(long)
})

test('closing or quitting asks first while a command runs', async () => {
  setUpShell()
  const page = await launch()
  await openTerminal(page)
  await answer('Cancel')
  await enter(page, 'sleep 60; echo awake')
  await page.waitForTimeout(300)
  await app.evaluate(({ app }) => app.quit())
  await expect.poll(asked).toEqual(['Quitting now could stop an install halfway.'])
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close())
  await expect
    .poll(asked)
    .toEqual([
      'Quitting now could stop an install halfway.',
      'Closing now could stop an install halfway.'
    ])
  // It still runs, and can be stopped by hand.
  await page.keyboard.press('Control+KeyC')
  await enter(page, 'echo still here')
  await expect(linesOf(page)).toContainText(/still here.*still here/s)

  // At the prompt there is nothing to ask. The app stays open without its window.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close())
  await expect
    .poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length))
    .toBe(0)
  expect(await asked()).toHaveLength(2)
  expect(await menuItem()).toBe('Show Terminal')

  // The menu opens a window for it.
  const next = app.waitForEvent('window')
  await app.evaluate(({ Menu }) => {
    const view = Menu.getApplicationMenu()!.items.find((item) => item.label === 'View')!
    view.submenu!.items[0]!.click()
  })
  const reopened = await next
  await expect(linesOf(reopened)).toContainText('ready>')
  await enter(reopened, 'sleep 60')
  await reopened.waitForTimeout(300)
  await answer('Quit')
  const closed = app.waitForEvent('close')
  // It is gone before it can answer.
  await app.evaluate(({ app }) => app.quit()).catch(() => {})
  await closed
})

test('the list and the terminal both have room in the smallest window at 150% zoom', async () => {
  setUpShell()
  writeFileSync(join(dir, 'settings.json'), JSON.stringify({ zoom: 150 }))
  const page = await launch()
  await checked(page)
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(860, 560))
  await openTerminal(page)
  const main = page.getByRole('main')
  const height = async (locator: Locator) => (await locator.boundingBox())!.height
  expect(await height(terminalOf(page))).toBeLessThanOrEqual((await height(main)) + 9)
  await main.evaluate((element) => element.scrollTo(0, 300))
  const soft = () =>
    main.evaluate((element) => {
      const style = element.ownerDocument.defaultView!.getComputedStyle(element)
      return parseFloat(style.getPropertyValue('--above')) / element.clientHeight
    })
  await expect.poll(soft).toBeCloseTo(0.2, 1)
  await enter(page, 'echo $LINES lines')
  await expect(linesOf(page)).toContainText(/[2-9] lines/)
})

import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import catalog from '../catalog/catalog.json'

// Every test gets its own empty data folder, so none of them touch the real settings.
let dir: string
let app: ElectronApplication
let problems: string[]

test.beforeEach(() => {
  // The real path, because the temporary folder is behind a symlink.
  dir = realpathSync(mkdtempSync(join(tmpdir(), 'mac-in-time-e2e-')))
  problems = []
})
test.afterEach(async () => {
  await app.close()
  rmSync(dir, { recursive: true, force: true })
  expect(problems).toEqual([])
})

async function launch(count = catalog.length) {
  // Playwright pins the light theme unless told not to.
  app = await _electron.launch({ args: ['.', `--user-data-dir=${dir}`], colorScheme: null })
  expect(await app.evaluate(({ app }) => app.getPath('userData'))).toBe(dir)
  // Record what would open instead of opening it.
  await app.evaluate(({ shell }) => {
    const opened: string[] = []
    Object.assign(globalThis, { opened })
    shell.openExternal = async (url) => void opened.push(url)
  })
  const page = await app.firstWindow()
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))
  await expect(page.getByRole('listitem')).toHaveCount(count)
  return page
}
/** Rows change size while statuses come in, which can make a drag miss. */
const checked = (page: Page) =>
  expect(page.getByRole('status')).toHaveText(/installed/, { timeout: 15_000 })
const opened = () =>
  app.evaluate(() => (globalThis as unknown as { opened: string[] }).opened.splice(0))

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
  await page.getByRole('button', { name: 'My list', exact: true }).click()
  await expect(rows).toHaveCount(catalog.length)

  const installed = page.getByRole('button', { name: /^Installed \d+$/ })
  await installed.click()
  await expect(rows).toHaveCount(Number((await installed.innerText()).split(' ')[1]))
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
  const choice = page.getByRole('group', { name: 'Theme' })
  await expect(choice.getByRole('button', { pressed: true })).toHaveText(/^(Light|Dark)$/)
  await choice.getByRole('button', { name: 'System' }).click()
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

test('a browser that will not open is reported', async () => {
  const page = await launch()
  await app.evaluate(({ shell }) => {
    shell.openExternal = () => Promise.reject(new Error('no browser'))
  })
  await page.getByRole('button', { name: 'Open the site for Git', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText("Couldn't open this link")
})

/** Makes both file dialogs "choose" this path. */
const choosePath = (path: string) =>
  app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: path })
  }, path)

/** A made-up app outside the scanned folders, which the file dialog then "chooses". */
async function chooseApp(name: string, bundleId: string) {
  const path = join(dir, `${name}.app`)
  mkdirSync(join(path, 'Contents'), { recursive: true })
  writeFileSync(
    join(path, 'Contents/Info.plist'),
    `<?xml version="1.0"?><plist version="1.0"><dict>
     <key>CFBundleIdentifier</key><string>${bundleId}</string></dict></plist>`
  )
  await choosePath(path)
}

test('apps and tools can be added, changed and deleted, by keyboard, and stay that way', async () => {
  let page = await launch()
  const CHOOSE = 'App: Choose from Applications…'
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = (name: string) => page.getByRole('textbox', { name, exact: true })
  const category = (name: string) => page.getByRole('region', { name, exact: true })

  // An app, with a problem on the way.
  await chooseApp('Notebook', 'com.example.notebook')
  await button('Add to my list').press('Enter')
  await button('App').press('Enter')
  await expect(button(CHOOSE)).toBeFocused()
  await button('Add').press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Choose an app')
  await button(CHOOSE).press('Enter')
  await expect(field('Name')).toHaveValue('Notebook')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('Productivity')
  await field('Link').fill('notebook.example.com')
  await field('Link').press('Enter')
  await expect(button('Add to my list')).toBeFocused()
  const notebook = category('Productivity').getByRole('listitem').filter({ hasText: 'Notebook' })
  // Waits for the check that began at launch, and then for the one that knows this app.
  await expect(notebook).toContainText('Added by hand', { timeout: 15_000 })
  await button('Open the site for Notebook').click()
  expect(await opened()).toEqual(['https://notebook.example.com/'])

  // The same one again.
  await button('Add to my list').press('Enter')
  await button('App').press('Enter')
  await button(CHOOSE).press('Enter')
  await expect(field('Name')).toHaveValue('Notebook')
  await field('Name').press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Notebook is already on your list')
  await field('Name').press('Escape')

  // A tool that is on every Mac.
  await button('Add to my list').press('Enter')
  await button('App').press('Enter')
  await page.getByRole('radio', { name: 'Command-line tool' }).press('Space')
  await field('Command').fill('../ls')
  await field('Name').fill('Zip')
  await field('Name').press('Enter')
  await expect(page.getByRole('alert')).toHaveText("Enter the command's name, such as rg")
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

  await button('Add to my list').press('Enter')
  await expect(button('Category')).toBeFocused()
  await button('Close').press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button('Add to my list')).toBeFocused()
  await button('Add to my list').press('Enter')
  await button('Category').press('Enter')
  await expect(name).toBeFocused()
  await name.fill('ai')
  await name.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('You already have a category called ai')
  await name.fill('Games')
  await name.press('Enter')
  await expect(button('Add to my list')).toBeFocused()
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
  await expect(page.getByRole('alert')).toHaveText("Couldn't move this app. Try again.")
  await expect(page.getByRole('region', { name: 'Essentials' }).getByRole('listitem')).toHaveCount(
    3
  )
})

test('moving with Tab shows a fill and never a ring', async () => {
  const page = await launch()
  /** What the focused control looks like, with and without the keyboard on it. */
  const look = () =>
    page.locator(':focus').evaluate((element) => {
      const shown = element.matches('[type=search], [type=radio]')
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
  await page.getByRole('button', { name: 'Add to my list' }).press('Enter')
  await walk(2)
  await page.getByRole('button', { name: 'App', exact: true }).press('Enter')
  await walk(8)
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
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('150%')
  const search = page.getByRole('searchbox').locator('..')
  await expect.poll(async () => (await search.boundingBox())!.x).toBeGreaterThan(80)
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('125%')
  await app.close()

  page = await launch()
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 125, opacity: 74 })
  await page.getByRole('button', { name: 'Settings' }).press('Enter')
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
  await page.getByRole('combobox', { name: 'Zoom' }).selectOption('110%')
  await choosePath(file)
  await button('Export…').press('Enter')
  await expect(page.getByText('Saved as My list.json')).toBeVisible()
  await app.close()

  // The reset.
  rmSync(join(dir, 'settings.json'))
  page = await launch()
  await button('Settings').press('Enter')
  await button('Import…').press('Enter')
  await expect(button('Cancel')).toBeFocused()

  // Files that are refused change nothing.
  const bad = join(dir, 'bad.json')
  const good = readFileSync(file, 'utf8')
  for (const text of ['{"links":', '{}', good.replace('https://example.com/git', 'javascript:x')]) {
    writeFileSync(bad, text)
    await choosePath(bad)
    await button('Choose a file…').press('Enter')
    await expect(page.getByRole('alert')).toContainText("isn't a list exported")
  }
  expect(readdirSync(dir)).not.toContain('settings.json')

  await choosePath(file)
  await button('Choose a file…').press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => windowLook(page)).toEqual({ zoom: 110, opacity: 100 })
  await expect(page.getByText('Imported your list')).toBeVisible()
  await expect(page.getByText('Brings back 1 built-in item')).toBeVisible()
  await button('My list').press('Enter')
  await expect(button('Edit Homebrew')).toHaveCount(0)
  await button('Open the site for My Git').press('Enter')
  expect(await opened()).toEqual(['https://example.com/git'])

  // Homebrew can't be added by hand, so this is its only way back.
  await button('Settings').press('Enter')
  await button('Restore').press('Enter')
  await expect(button('Restore')).toHaveCount(0)
  await expect(page.getByRole('main')).toBeFocused()
  await button('My list').press('Enter')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
})

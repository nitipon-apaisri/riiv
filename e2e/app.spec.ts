import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron, expect, test, type ElectronApplication } from '@playwright/test'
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

async function launch() {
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
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
  return page
}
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
  await page.getByRole('button', { name: 'My list' }).click()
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

  // Switching back follows the Mac again.
  await page.getByRole('button', { name: /^Switch to (light|dark) theme$/ }).click()
  await expect.poll(theme).toBe(before)
  expect(JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')).theme).toBe('system')
})

test('a link can be opened, changed, cleared, added and restored, by keyboard', async () => {
  let page = await launch()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = page.getByRole('textbox', { name: 'Link for Git', exact: true })

  await button('Open the site for Git').press('Enter')
  expect(await opened()).toEqual(['https://git-scm.com/'])

  await button('Edit link for Git').press('Enter')
  await expect(field).toBeFocused()
  await expect(button('Use official link')).toHaveCount(0)
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'slack://open']) {
    await field.fill(bad)
    await field.press('Enter')
    await expect(page.getByRole('alert')).toHaveText(
      'Enter a web address, such as https://example.com'
    )
  }
  await field.press('Escape')
  await expect(button('Edit link for Git')).toBeFocused()
  await button('Open the site for Git').click()
  expect(await opened()).toEqual(['https://git-scm.com/'])

  await button('Edit link for Git').press('Enter')
  await field.fill('example.com/git')
  await field.press('Enter')
  await expect(button('Edit link for Git')).toBeFocused()
  await app.close()

  page = await launch()
  await button('Open the site for Git').click()
  expect(await opened()).toEqual(['https://example.com/git'])

  const field2 = page.getByRole('textbox', { name: 'Link for Git', exact: true })
  await button('Edit link for Git').press('Enter')
  await field2.fill('')
  await field2.press('Enter')
  await expect(button('Add a link for Git')).toBeFocused()
  await expect(button('Open the site for Git')).toHaveCount(0)

  await button('Add a link for Git').press('Enter')
  await button('Use official link').click()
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

test('an editor hidden by a search is closed, and does not take the keyboard back', async () => {
  const page = await launch()
  await page.getByRole('button', { name: 'Edit link for Git', exact: true }).press('Enter')
  const search = page.getByRole('searchbox', { name: 'Search my list' })
  await search.fill('ripgrep')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await search.fill('')
  await expect(page.getByRole('listitem')).toHaveCount(catalog.length)
  await expect(search).toBeFocused()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0)
})

test('a browser that will not open is reported', async () => {
  const page = await launch()
  await app.evaluate(({ shell }) => {
    shell.openExternal = () => Promise.reject(new Error('no browser'))
  })
  await page.getByRole('button', { name: 'Open the site for Git', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText("Couldn't open this link")
})

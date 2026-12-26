import { _electron, expect, test } from '@playwright/test'
import catalog from '../catalog/catalog.json'

test('the list fills in, and search and tabs narrow it', async () => {
  // Playwright pins the light theme unless told not to.
  const app = await _electron.launch({ args: ['.'], colorScheme: null })
  const page = await app.firstWindow()
  const problems: string[] = []
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))

  const rows = page.getByRole('listitem')
  await expect(rows).toHaveCount(catalog.length)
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

  const theme = page.getByRole('button', { name: /^Switch to (light|dark) theme$/ })
  const before = await page.locator('html').getAttribute('data-theme')
  await theme.click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    before === 'dark' ? 'light' : 'dark'
  )

  expect(problems).toEqual([])
  await app.close()
})

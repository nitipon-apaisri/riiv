import { expect, test } from 'vitest'
import { exportText, readImport } from '../src/main/backup'
import type { Item } from '../src/shared/catalog.schema'
import { mergeList, NO_EDITS } from '../src/shared/list'
import type { Exported } from '../src/main/store'

const git: Item = {
  id: 'git',
  name: 'Git',
  description: '',
  category: 'essentials',
  url: '',
  detect: { binaries: ['git'] }
}
const added = { ...git, id: 'mine', name: 'Mine', url: '' as const, detect: { binaries: ['mine'] } }
const saved: Exported = {
  links: { mine: 'https://example.com/' },
  list: {
    ...NO_EDITS,
    added: [added],
    deleted: ['git'],
    order: ['mine', 'git'],
    categories: [{ id: 'x', label: 'X' }]
  },
  theme: 'dark',
  light: 'white',
  dark: 'pine',
  icon: 'eclipse',
  opacity: 74,
  blur: 20,
  zoom: 125,
  sort: 'name',
  layout: 'cards',
  badges: false,
  marks: false,
  collapsed: ['x']
}
const file = (change: object) =>
  JSON.stringify({ ...JSON.parse(exportText([git], saved)), ...change })
const withList = (change: object) => file({ list: { ...saved.list, ...change } })

test('what is exported can be imported', () => {
  expect(readImport([git], exportText([git], saved))).toEqual(saved)
})

test('a file from before there was a blur setting gets the default', () => {
  expect(readImport([git], file({ blur: undefined }))).toEqual({ ...saved, blur: 49 })
})

test('a file from before there were backgrounds and icons gets the defaults', () => {
  const old = file({ light: undefined, dark: undefined, icon: undefined, sort: undefined })
  const defaults = { light: 'cream', dark: 'graphite', icon: 'cream', sort: 'mine' }
  expect(readImport([git], old)).toEqual({ ...saved, ...defaults })
})

test('a file from before the badges and marks could be hidden shows them', () => {
  const old = file({ badges: undefined, marks: undefined })
  expect(readImport([git], old)).toEqual({ ...saved, badges: true, marks: true })
})

test('a file from before categories could be folded opens them all', () => {
  expect(readImport([git], file({ collapsed: undefined }))).toEqual({ ...saved, collapsed: [] })
})

test.each([undefined, 'from-a-newer-version'])('the layout %s becomes the list', (layout) => {
  expect(readImport([git], file({ layout }))).toEqual({ ...saved, layout: 'list' })
})

test('a file exported by Mac In Time, the old name, still imports', () => {
  expect(readImport([git], file({ app: 'mac-in-time' }))).toEqual(saved)
})

test('settings this version does not know are left out', () => {
  expect(readImport([git], file({ future: 1 }))).toEqual(saved)
})

test.each([
  ['nothing', ''],
  ['broken JSON', '{"app":'],
  ['another JSON file', '{"name": "x", "links": {}}'],
  ['an empty object', '{}'],
  ['a list', '[]'],
  ['a script as a link', file({ links: { git: 'javascript:alert(1)' } })],
  ['a word as a link', file({ links: { git: 'hello' } })],
  ['a file as a link', file({ links: { git: 'file:///etc/passwd' } })],
  ['a link that hides its site', file({ links: { git: 'https://apple.com@example.com/' } })],
  [
    'an added app with a link of its own',
    withList({ added: [{ ...added, url: 'https://a.com' }] })
  ],
  ['a path as a command', withList({ added: [{ ...added, detect: { binaries: ['../x'] } }] })],
  ['the same app twice', withList({ added: [added, added] })],
  ['an added app with a built-in ID', withList({ added: [{ ...added, id: 'git' }] })],
  [
    'the same category twice',
    withList({ categories: [saved.list.categories![0], { id: 'x', label: 'Y' }] })
  ],
  ['no categories', withList({ categories: [] })],
  ['a name that is too long', withList({ changed: { git: { name: 'x'.repeat(101) } } })],
  ['more than a megabyte', file({ padding: 'x'.repeat(1_000_001) })]
])('%s is refused', (_, text) => {
  expect(readImport([git], text)).toEqual({
    error: "This isn't a list exported from RIIV, or it's damaged."
  })
})

test('a file from a newer version says so', () => {
  expect(readImport([git], file({ version: 2 }))).toEqual({
    error: 'This list comes from a newer version of RIIV. Update the app first.'
  })
})

test('an app that is left out leaves nothing the user typed in the file', () => {
  const zip = { ...added, id: 'zip', name: 'Zip', detect: { binaries: ['zip'] } }
  const full: Exported = {
    ...saved,
    links: { git: 'https://secret.example/', mine: 'https://secret.example/', zip: '' },
    list: {
      ...NO_EDITS,
      added: [{ ...added, description: 'secret' }, zip],
      changed: { git: { name: 'secret', category: 'x' }, mine: { name: 'secret' } },
      hidden: ['git', 'mine', 'zip'],
      order: ['mine', 'zip', 'git'],
      categories: [
        { id: 'essentials', label: 'Essentials' },
        { id: 'x', label: 'X' }
      ]
    }
  }
  const text = exportText([git], full, ['git', 'mine', 'gone'])
  expect(text).not.toMatch(/secret|"mine"/)
  const read = readImport([git], text)
  if ('error' in read) throw new Error(read.error)
  expect(read.list).toMatchObject({ added: [zip], deleted: ['git'], hidden: ['zip'] })
  expect(read.links).toEqual({ zip: '' })
  expect(mergeList([git], read.list).categories.map((c) => c.id)).toEqual(['essentials', 'x'])
  // Leaving nothing out changes nothing.
  expect(readImport([git], exportText([git], full))).toEqual(full)
})

test('a deleted app leaves nothing the user typed in the file', () => {
  const full: Exported = {
    ...saved,
    // The last one is from an older version of the built-in list.
    links: { git: 'https://secret.example/', gone: 'https://secret.example/' },
    list: { ...NO_EDITS, changed: { git: { name: 'secret' } }, deleted: ['git'] }
  }
  const text = exportText([git], full)
  expect(text).not.toContain('secret')
  expect(readImport([git], text)).toMatchObject({ links: {}, list: { deleted: ['git'] } })
})

test('an export never says what was left out of the last one', () => {
  const onThisMac = { ...saved, leftOut: ['git'] }
  expect(exportText([git], onThisMac)).not.toContain('leftOut')
})

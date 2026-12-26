import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { openStore } from '../src/main/store'

let dir: string
let file: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mac-in-time-store-'))
  file = join(dir, 'settings.json')
})
afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

test('starts with defaults, and reads back what it saved', () => {
  const store = openStore(join(dir, 'new-folder'))
  expect(store.get()).toEqual({ links: {}, theme: 'system' })
  store.set({ links: { git: '' } })
  store.set({ theme: 'dark' })
  expect(openStore(join(dir, 'new-folder')).get()).toEqual({ links: { git: '' }, theme: 'dark' })
  expect(readdirSync(join(dir, 'new-folder'))).toEqual(['settings.json'])
})

test.each([
  ['cut off', '{"links": {"git": "htt'],
  ['empty', ''],
  ['of another shape', '{"links": ["git"]}']
])('a file that is %s is set aside, not overwritten', (_, text) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  writeFileSync(file, text)
  const store = openStore(dir)
  expect(store.get()).toEqual({ links: {}, theme: 'system' })
  store.set({ theme: 'light' })
  const [backup] = readdirSync(dir).filter((name) => name.includes('damaged'))
  expect(readFileSync(join(dir, backup!), 'utf8')).toBe(text)
})

test('keeps links for items it does not know, and settings from a newer version', () => {
  writeFileSync(file, '{"links": {"gone": "https://a.com/"}, "theme": "sepia", "zoom": 110}')
  const store = openStore(dir)
  expect(store.get()).toMatchObject({ links: { gone: 'https://a.com/' }, theme: 'system' })
  store.set({ theme: 'dark' })
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({
    links: { gone: 'https://a.com/' },
    theme: 'dark',
    zoom: 110
  })
})

test('a save that fails says so and changes nothing', () => {
  const store = openStore(dir)
  rmSync(dir, { recursive: true })
  writeFileSync(dir, 'a file where the folder should be')
  expect(() => store.set({ theme: 'dark' })).toThrow()
  expect(store.get().theme).toBe('system')
})

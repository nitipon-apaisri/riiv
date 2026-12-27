import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { bringOldSettings, openStore } from '../src/main/store'
import { NO_EDITS } from '../src/shared/list'

const DEFAULTS = {
  links: {},
  list: NO_EDITS,
  theme: 'system',
  light: 'cream',
  dark: 'graphite',
  icon: 'cream',
  opacity: 100,
  blur: 49,
  zoom: 100,
  sort: 'mine',
  layout: 'list',
  badges: true,
  marks: true,
  collapsed: [],
  leftOut: []
}

let dir: string
let file: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'riiv-store-'))
  file = join(dir, 'settings.json')
})
afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

test('starts with defaults, and reads back what it saved', () => {
  const store = openStore(join(dir, 'new-folder'))
  expect(store.get()).toEqual(DEFAULTS)
  store.set({ links: { git: '' } })
  store.set({ theme: 'dark' })
  const list = { ...NO_EDITS, deleted: ['git'] }
  store.set({ list })
  store.set({ light: 'white', dark: 'pine', icon: 'eclipse' })
  store.set({ opacity: 74, blur: 20, zoom: 125 })
  store.set({ sort: 'missing', layout: 'table', badges: false, marks: false })
  store.set({ collapsed: ['ai'], leftOut: ['git'] })
  expect(openStore(join(dir, 'new-folder')).get()).toEqual({
    links: { git: '' },
    list,
    theme: 'dark',
    light: 'white',
    dark: 'pine',
    icon: 'eclipse',
    opacity: 74,
    blur: 20,
    zoom: 125,
    sort: 'missing',
    layout: 'table',
    badges: false,
    marks: false,
    collapsed: ['ai'],
    leftOut: ['git']
  })
  expect(readdirSync(join(dir, 'new-folder'))).toEqual(['settings.json'])
})

test('brings the settings of Mac In Time along once, and leaves the originals', () => {
  const [old, now] = [join(dir, 'mac-in-time'), join(dir, 'riiv')]
  bringOldSettings(now)
  expect(openStore(now).isNew()).toBe(true)

  mkdirSync(old)
  openStore(old).set({ links: { git: '' }, theme: 'dark' })
  bringOldSettings(now)
  const store = openStore(now)
  expect(store.isNew()).toBe(false)
  expect(store.get()).toEqual({ ...DEFAULTS, links: { git: '' }, theme: 'dark' })
  expect(openStore(old).get()).toEqual(store.get())

  store.set({ theme: 'light' })
  bringOldSettings(now)
  expect(openStore(now).get().theme).toBe('light')
  expect(readdirSync(now)).toEqual(['settings.json'])
})

test('is new until something is saved, and again after a damaged file', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const store = openStore(dir)
  expect(store.isNew()).toBe(true)
  store.set({})
  expect(store.isNew()).toBe(false)
  expect(openStore(dir).isNew()).toBe(false)
  writeFileSync(file, 'damaged')
  expect(openStore(dir).isNew()).toBe(true)
})

test.each([
  ['cut off', '{"links": {"git": "htt'],
  ['empty', ''],
  ['of another shape', '{"links": ["git"]}'],
  ['holding a broken app', '{"list": {"added": [{"id": "x"}]}}']
])('a file that is %s is set aside, not overwritten', (_, text) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  writeFileSync(file, text)
  const store = openStore(dir)
  expect(store.get()).toEqual(DEFAULTS)
  store.set({ theme: 'light' })
  const [backup] = readdirSync(dir).filter((name) => name.includes('damaged'))
  expect(readFileSync(join(dir, backup!), 'utf8')).toBe(text)
})

test('keeps links for items it does not know, and settings from a newer version', () => {
  writeFileSync(
    file,
    '{"links": {"gone": "https://a.com/"}, "theme": "sepia", "light": "pine", "dark": "white", "icon": "../x", "opacity": 5, "blur": 65, "zoom": 99, "future": 1}'
  )
  const store = openStore(dir)
  const links = { gone: 'https://a.com/' }
  expect(store.get()).toMatchObject({ ...DEFAULTS, links })
  store.set({ theme: 'dark' })
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({
    ...DEFAULTS,
    links,
    theme: 'dark',
    future: 1
  })
})

test('a save that fails says so and changes nothing', () => {
  const store = openStore(dir)
  rmSync(dir, { recursive: true })
  writeFileSync(dir, 'a file where the folder should be')
  expect(() => store.set({ theme: 'dark' })).toThrow()
  expect(store.get().theme).toBe('system')
})

test('replacing everything keeps the old file beside the new one', () => {
  const store = openStore(dir)
  store.set({ theme: 'dark' })
  const old = readFileSync(file, 'utf8')
  const next = { ...store.get(), opacity: 60 }
  store.replace(next)
  expect(openStore(dir).get()).toEqual(next)
  const [backup] = readdirSync(dir).filter((name) => name.includes('before-import'))
  expect(readFileSync(join(dir, backup!), 'utf8')).toBe(old)
})

test('replacing works before anything was saved', () => {
  const store = openStore(join(dir, 'new-folder'))
  store.replace({ ...store.get(), theme: 'dark' })
  expect(openStore(join(dir, 'new-folder')).get().theme).toBe('dark')
})

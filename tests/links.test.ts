import { expect, test } from 'vitest'
import { changeLink, webAddress } from '../src/main/links'
import { linkOf } from '../src/shared/link'

test.each([
  ['https://example.com', 'https://example.com/'],
  ['  http://example.com/a?b=c#d  ', 'http://example.com/a?b=c#d'],
  ['example.com', 'https://example.com/'],
  ['example.com:8080/x', 'https://example.com:8080/x'],
  ['HTTPS://Example.com', 'https://example.com/'],
  ['https://例え.jp', 'https://xn--r8jz45g.jp/']
])('%s is a web address', (text, url) => {
  expect(webAddress(text)).toBe(url)
})

test.each([
  '',
  'hello',
  'localhost:3000',
  'https://',
  'https://.',
  'javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  ' javascript:alert(1)//example.com',
  'java\nscript:alert(1)',
  'https://exa\tmple.com',
  'https://example.com/a b',
  'file:///etc/passwd',
  '/etc/passwd',
  'data:text/html,<script>alert(1)</script>',
  'blob:https://example.com/x',
  'slack://open.example.com',
  'x-apple.systempreferences:com.apple.preference',
  'ftp://example.com',
  'view-source:https://example.com',
  'https://user:secret@example.com',
  'https://apple.com@example.com'
])('%j is refused', (text) => {
  expect(webAddress(text)).toBeNull()
})

const item = { id: 'git', url: 'https://git-scm.com' }

test('changing, clearing and restoring a link', () => {
  const changed = changeLink({ node: 'https://a.com/' }, item, 'example.com')
  expect(changed).toEqual({ node: 'https://a.com/', git: 'https://example.com/' })

  const cleared = changeLink(changed!, item, '  ')
  expect(cleared).toEqual({ node: 'https://a.com/', git: '' })
  expect(linkOf(item, cleared!)).toBe('')

  expect(changeLink(cleared!, item, item.url)).toEqual({ node: 'https://a.com/' })
})

test('a refused link changes nothing', () => {
  expect(changeLink({}, item, 'javascript:alert(1)')).toBeNull()
})

test("the list's own link is not kept as a change, so it follows catalog updates", () => {
  expect(changeLink({ git: 'https://example.com/' }, item, 'https://git-scm.com/')).toEqual({})
  expect(changeLink({}, { id: 'x', url: '' }, '')).toEqual({})
})

test('a changed link survives a catalog whose own link changed', () => {
  const links = changeLink({}, item, 'example.com')!
  const updated = { ...item, url: 'https://git.example.org' }
  expect(linkOf(updated, links)).toBe('https://example.com/')
  expect(linkOf(updated, {})).toBe('https://git.example.org')
})

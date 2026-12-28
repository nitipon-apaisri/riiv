import { expect, test } from 'vitest'
import catalog from '../catalog/catalog.json'
import { catalogSchema } from '../src/shared/catalog.schema'

const git = catalog.find((i) => i.id === 'git')!

test('catalog.json matches the schema', () => {
  expect(catalogSchema.safeParse(catalog).error).toBeUndefined()
})

test('nothing is added to the list', () => {
  // A new item would show up on every list that started empty: only these are marked as deleted.
  expect(catalog).toHaveLength(77)
})

test.each([
  ['a duplicate id', [git, git]],
  ['an item with no checks', [{ ...git, detect: {} }]],
  ['a misspelled check', [{ ...git, detect: { ...git.detect, binary: ['git'] } }]],
  ['a javascript: link', [{ ...git, url: 'javascript:alert(1)' }]],
  ['a file: link', [{ ...git, url: 'file:///etc/passwd' }]]
])('rejects %s', (_, items) => {
  expect(catalogSchema.safeParse(items).success).toBe(false)
})

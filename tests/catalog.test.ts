import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import catalog from '../catalog/catalog.json'
import { catalogSchema } from '../src/shared/catalog.schema'

const git = catalog.find((i) => i.id === 'git')!

test('catalog.json matches the schema', () => {
  expect(catalogSchema.safeParse(catalog).error).toBeUndefined()
})

test('every icon file exists', () => {
  const files = catalog.flatMap((i) => i.icon ?? [])
  expect(files.filter((file) => !existsSync(`catalog/icons/${file}`))).toEqual([])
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

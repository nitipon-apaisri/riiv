import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { detectAll } from '../src/main/detect'
import { identifyApp } from '../src/main/detect/apps'
import { parsePath } from '../src/main/detect/cli'
import { run as realRun } from '../src/main/detect/run'
import type { Item } from '../src/shared/catalog.schema'

const PLUTIL = '/usr/bin/plutil'
const XCODE_SELECT = '/usr/bin/xcode-select'
const ZSH = '/bin/zsh'

let root: string
let calls: string[]
/** What each command prints. An Error is thrown instead. */
let output: Record<string, string | Error>
/** Info.plist values by app file name. */
let plists: Record<string, Record<string, string> | Error>

const timeout = () => Object.assign(new Error('Command failed'), { killed: true })

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'riiv-'))
  calls = []
  plists = {}
  output = {
    [XCODE_SELECT]: new Error('unable to get active developer directory'),
    [ZSH]: `welcome back!\n__PATH__${root}/bin:/usr/bin__PATH__`
  }
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function file(path: string, mode = 0o755): string {
  const full = join(root, path)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, '')
  chmodSync(full, mode)
  return full
}

function app(name: string, id: string, version = '1.0', appStore = false): void {
  file(`Applications/${name}.app/Contents/Info.plist`)
  if (appStore) file(`Applications/${name}.app/Contents/_MASReceipt/receipt`)
  plists[`${name}.app`] = { CFBundleIdentifier: id, CFBundleShortVersionString: version }
}

/** Installs a fake Homebrew that prints `out`. */
function brew(out: unknown): void {
  output[file('homebrew/bin/brew')] =
    out instanceof Error || typeof out === 'string' ? out : JSON.stringify(out)
}

async function run(command: string, args: string[]): Promise<string> {
  calls.push(command)
  if (command === PLUTIL) {
    const plist = plists[args.at(-1)!.split('/').at(-3)!]
    if (plist instanceof Error) throw plist
    const value = plist?.[args[1]!]
    if (value === undefined) throw new Error('Could not extract value')
    return `${value}\n`
  }
  const out = output[command]
  if (out === undefined) throw new Error(`Unexpected command: ${command}`)
  if (out instanceof Error) throw out
  return out
}

async function detect(checks: Item['detect'], id = 'thing') {
  const item: Item = { id, name: id, description: id, category: 'cli', url: '', detect: checks }
  const statuses = await detectAll([item], {
    run,
    home: root,
    appDirs: [join(root, 'Applications'), join(root, 'no-such-folder')],
    toolDirs: ['/usr/bin', join(root, '.local/bin')],
    brewPaths: [join(root, 'homebrew/bin/brew')]
  })
  return statuses[id]
}

const formula = (token: string) => ({ brew: { type: 'formula' as const, token } })
const cask = (token: string) => ({ brew: { type: 'cask' as const, token } })
const nothingInBrew = { formulae: [], casks: [] }

test('an app from Homebrew', async () => {
  app('Vorssaint', 'com.vorssaint.utils', '3.2')
  brew({ formulae: [], casks: [{ token: 'vorssaint', installed: '3.1,99' }] })
  expect(await detect({ ...cask('vorssaint'), bundleIds: ['com.vorssaint.utils'] })).toEqual({
    state: 'installed',
    source: 'homebrew',
    version: '3.2',
    path: join(root, 'Applications/Vorssaint.app')
  })
})

test('an app added by hand, found by bundle ID and not by file name', async () => {
  app('GatherV2', 'com.gather.GatherV2')
  brew(nothingInBrew)
  expect(await detect({ bundleIds: ['com.gather.GatherV2'] })).toMatchObject({
    state: 'installed',
    source: 'manual',
    version: '1.0'
  })
})

test('an app from the App Store', async () => {
  app('LINE', 'jp.naver.line.mac', '9.1', true)
  expect(await detect({ bundleIds: ['jp.naver.line.mac'] })).toMatchObject({ source: 'appstore' })
})

test('a missing item, on a Mac with nothing on it', async () => {
  expect(
    await detect({ ...cask('slack'), bundleIds: ['com.x'], binaries: ['no-such'], paths: ['~/x'] })
  ).toEqual({ state: 'missing' })
})

test('a Homebrew tool, matched on its short name', async () => {
  brew({
    formulae: [
      {
        name: 'terraform',
        full_name: 'hashicorp/tap/terraform',
        installed: [{ version: '1.16.0' }, { version: '1.17.3' }]
      }
    ],
    casks: []
  })
  expect(await detect(formula('terraform'))).toEqual({
    state: 'installed',
    source: 'homebrew',
    version: '1.17.3'
  })
})

test('a tool Homebrew leaves out of its own list', async () => {
  brew(nothingInBrew)
  const real = file('homebrew/Cellar/mongodb-community@7.0/7.0.35/bin/mongod')
  mkdirSync(join(root, 'bin'))
  symlinkSync(real, join(root, 'bin/mongod'))
  expect(await detect({ ...formula('mongodb-community@7.0'), binaries: ['mongod'] })).toMatchObject(
    { state: 'installed', source: 'homebrew', version: '7.0.35' }
  )
})

test('a tool added by hand', async () => {
  const path = file('bin/bun')
  expect(await detect({ binaries: ['bun'] })).toEqual({
    state: 'installed',
    source: 'manual',
    path
  })
})

test('a file that is not executable, or a folder, is not a tool', async () => {
  file('bin/bun', 0o644)
  mkdirSync(join(root, 'bin/uv'))
  expect(await detect({ binaries: ['bun', 'uv'] })).toEqual({ state: 'missing' })
})

test('a path under the home folder', async () => {
  const path = file('.nvm/nvm.sh', 0o644)
  expect(await detect({ paths: ['~/.nvm/nvm.sh'] })).toMatchObject({ state: 'installed', path })
})

test('Homebrew itself has no source', async () => {
  brew(nothingInBrew)
  const path = join(root, 'homebrew/bin/brew')
  expect(await detect({ paths: [path] }, 'homebrew')).toEqual({ state: 'installed', path })
})

// macOS itself puts these in /usr/bin, so the real folder is used here.
test.each(['git', 'python3', 'clang', 'make', 'swift', 'gcc', 'pip3'])(
  '/usr/bin/%s counts only with the Command Line Tools, and is never run',
  async (name) => {
    expect(await detect({ binaries: [name] })).toEqual({ state: 'missing' })

    output[XCODE_SELECT] = `${root}\n`
    expect(await detect({ binaries: [name] })).toMatchObject({
      state: 'installed',
      source: 'system',
      path: `/usr/bin/${name}`
    })

    output[XCODE_SELECT] = timeout()
    expect(await detect({ binaries: [name] })).toMatchObject({ state: 'error' })
    expect(new Set(calls)).toEqual(new Set([XCODE_SELECT, ZSH]))
  }
)

test('the Command Line Tools', async () => {
  const checks = { paths: [join(root, 'no-such-folder')] }
  expect(await detect(checks, 'clt')).toEqual({ state: 'missing' })

  output[XCODE_SELECT] = join(root, 'deleted')
  expect(await detect(checks, 'clt')).toEqual({ state: 'missing' })

  output[XCODE_SELECT] = `${root}\n`
  expect(await detect(checks, 'clt')).toEqual({ state: 'installed', source: 'system', path: root })

  output[XCODE_SELECT] = timeout()
  expect(await detect(checks, 'clt')).toMatchObject({ state: 'error' })
})

test.each([
  ['nothing', ''],
  ['broken JSON', '{"formulae": ['],
  ['JSON of another shape', { formulae: [{ nom: 'gh' }] }],
  ['a timeout', timeout()]
])('Homebrew answers with %s: error, not missing', async (_, out) => {
  brew(out)
  expect(await detect(formula('gh'))).toMatchObject({
    state: 'error',
    error: expect.stringContaining('Homebrew')
  })
  // Another check that passes still wins.
  file('bin/gh')
  expect(await detect({ ...formula('gh'), binaries: ['gh'] })).toMatchObject({ state: 'installed' })
})

test('an app that takes too long to read: error, but a broken one is skipped', async () => {
  app('Broken', 'unused')
  plists['Broken.app'] = new Error('Could not extract value')
  expect(await detect({ bundleIds: ['com.x'] })).toEqual({ state: 'missing' })

  plists['Broken.app'] = timeout()
  expect(await detect({ bundleIds: ['com.x'] })).toMatchObject({ state: 'error' })
})

test('without the PATH, the usual folders still count and the rest is an error', async () => {
  output[ZSH] = timeout()
  file('.local/bin/claude')
  expect(await detect({ binaries: ['claude'] })).toMatchObject({ state: 'installed' })
  expect(await detect({ binaries: ['no-such'] })).toMatchObject({ state: 'error' })
})

test('parsePath ignores what the shell setup prints', () => {
  expect(parsePath('hi\n__PATH__/a:/b c__PATH__bye')).toEqual(['/a', '/b c'])
  expect(parsePath('__PATH__/a::.:rel:/b__PATH__')).toEqual(['/a', '/b'])
  expect(parsePath('')).toBeNull()
  expect(parsePath('__PATH____PATH__')).toBeNull()
})

const identify = (path: string) =>
  identifyApp(run, join(root, path), {
    home: root,
    appDirs: [join(root, 'Applications')],
    brewPaths: [join(root, 'homebrew/bin/brew')]
  })

test('a chosen app is known by the bundle ID read from it', async () => {
  app('Obsidian', 'md.obsidian')
  expect(await identify('Applications/Obsidian.app')).toEqual({
    name: 'Obsidian',
    detect: { bundleIds: ['md.obsidian'] }
  })
})

test('a chosen app that Homebrew installed also gets its Homebrew name', async () => {
  app('Obsidian', 'md.obsidian')
  brew(nothingInBrew)
  mkdirSync(join(root, 'homebrew/Caskroom/other/1.0'), { recursive: true })
  mkdirSync(join(root, 'homebrew/Caskroom/obsidian/1.9'), { recursive: true })
  symlinkSync(
    join(root, 'Applications/Obsidian.app'),
    join(root, 'homebrew/Caskroom/obsidian/1.9/Obsidian.app')
  )
  expect((await identify('Applications/Obsidian.app'))?.detect).toEqual({
    bundleIds: ['md.obsidian'],
    ...cask('obsidian')
  })
})

test('a chosen app in a folder that is not scanned is found again by its path', async () => {
  app('Suite/Photo', 'com.example.photo')
  plists['Photo.app'] = plists['Suite/Photo.app']!
  const chosen = await identify('Applications/Suite/Photo.app')
  expect(chosen?.detect).toEqual({
    bundleIds: ['com.example.photo'],
    paths: ['~/Applications/Suite/Photo.app']
  })
  expect(await detect(chosen!.detect)).toMatchObject({ state: 'installed' })
})

test('something without a bundle ID is not an app', async () => {
  expect(await identify('Applications/Nothing.app')).toBeNull()
})

test('Homebrew does not report the checks to its usage statistics', async () => {
  expect(await realRun('/usr/bin/printenv', ['HOMEBREW_NO_ANALYTICS'])).toBe('1\n')
})

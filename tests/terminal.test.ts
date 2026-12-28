import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createTerminal, shellEnv, shellPath, type Pty } from '../src/main/terminal'

const SIZE = { cols: 80, rows: 24 }

/** A shell that does only what the test tells it. */
function fakeShell(pid: number) {
  let say: (data: string) => void = () => {}
  let leave: () => void = () => {}
  const pty = {
    pid,
    onData: (listener: typeof say) => void (say = listener),
    onExit: (listener: typeof leave) => void (leave = listener),
    write: vi.fn(),
    resize: vi.fn(),
    kill: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn()
  } satisfies Pty
  return { pty, say: (data: string) => say(data), leave: () => leave() }
}

function setup() {
  const shells: ReturnType<typeof fakeShell>[] = []
  /** The process group that has the terminal. The shell's own at the prompt. */
  let front: number | null = null
  const on = { data: vi.fn(), exit: vi.fn(), idle: vi.fn() }
  const run = vi.fn(async () => `  ${front ?? shells.at(-1)!.pty.pid}\n`)
  const spawn = vi.fn(() => {
    const shell = fakeShell(100 + shells.length)
    shells.push(shell)
    return shell.pty
  })
  const terminal = createTerminal(on, run, spawn)
  return { terminal, shells, on, run, spawn, inFront: (pid: number | null) => (front = pid) }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('keys reach the shell, and its output comes back', () => {
  const { terminal, shells, on } = setup()
  terminal.start(SIZE)
  terminal.write('ls\r')
  terminal.resize({ cols: 100, rows: 30 })
  shells[0]!.say('file')
  expect(shells[0]!.pty.write).toHaveBeenCalledWith('ls\r')
  expect(shells[0]!.pty.resize).toHaveBeenCalledWith(100, 30)
  expect(on.data).toHaveBeenCalledWith('file')
})

test('wrong sizes and wrong input are refused', () => {
  const { terminal, shells, spawn } = setup()
  for (const size of [
    null,
    {},
    { cols: 0, rows: 24 },
    { cols: 80, rows: 1.5 },
    { cols: 1e6, rows: 24 }
  ]) {
    expect(() => terminal.start(size)).toThrow()
  }
  expect(spawn).not.toHaveBeenCalled()
  terminal.start(SIZE)
  for (const data of [5, null, ['ls\r'], 'x'.repeat(1_000_001)]) {
    expect(() => terminal.write(data)).toThrow()
  }
  expect(() => terminal.resize({ cols: 80 })).toThrow()
  expect(shells[0]!.pty.write).not.toHaveBeenCalled()
  expect(shells[0]!.pty.resize).not.toHaveBeenCalled()
})

test('a command that ends is noticed once, after its output is quiet', async () => {
  const { terminal, shells, on, inFront } = setup()
  terminal.start(SIZE)
  terminal.write('brew install ripgrep\r')
  inFront(200)
  shells[0]!.say('Fetching')
  await vi.advanceTimersByTimeAsync(5000)
  expect(on.idle).not.toHaveBeenCalled()

  inFront(null)
  shells[0]!.say('~ % ')
  await vi.advanceTimersByTimeAsync(499)
  shells[0]!.say('\x1b[?2004h')
  await vi.advanceTimersByTimeAsync(499)
  expect(on.idle).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(on.idle).toHaveBeenCalledTimes(1)

  shells[0]!.say('something in the background')
  await vi.advanceTimersByTimeAsync(5000)
  expect(on.idle).toHaveBeenCalledTimes(1)
})

test('nothing is looked at while the user only types', async () => {
  const { terminal, shells, on, run } = setup()
  terminal.start(SIZE)
  shells[0]!.say('~ % ')
  terminal.write('l')
  shells[0]!.say('l')
  await vi.advanceTimersByTimeAsync(5000)
  expect(run).not.toHaveBeenCalled()
  expect(on.idle).not.toHaveBeenCalled()
})

test('a shell that ends is reported and counts as the end of a command', async () => {
  const { terminal, shells, on } = setup()
  terminal.start(SIZE)
  terminal.write('exit\r')
  shells[0]!.leave()
  expect(on.exit).toHaveBeenCalledTimes(1)
  expect(on.idle).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(5000)
  expect(on.idle).toHaveBeenCalledTimes(1)
  // A key pressed just then has nowhere to go.
  terminal.write('x')
  terminal.resize(SIZE)
  expect(terminal.isRunning()).toBe(false)
  expect(await terminal.isBusy()).toBe(false)
})

test('starting again ends the old shell, which then has no say', () => {
  const { terminal, shells, on } = setup()
  terminal.start(SIZE)
  terminal.start(SIZE)
  expect(shells[0]!.pty.kill).toHaveBeenCalledTimes(1)
  shells[0]!.say('late')
  shells[0]!.leave()
  expect(on.data).not.toHaveBeenCalled()
  expect(on.exit).not.toHaveBeenCalled()
  terminal.write('x')
  expect(shells[1]!.pty.write).toHaveBeenCalledWith('x')
})

test('it is busy while something other than the shell has the terminal', async () => {
  const { terminal, run, inFront } = setup()
  expect(await terminal.isBusy()).toBe(false)
  terminal.start(SIZE)
  expect(await terminal.isBusy()).toBe(false)
  expect(run).toHaveBeenLastCalledWith('/bin/ps', ['-o', 'tpgid=', '-p', '100'])
  inFront(200)
  expect(await terminal.isBusy()).toBe(true)
  run.mockRejectedValueOnce(new Error('timed out'))
  expect(await terminal.isBusy()).toBe(true)
  terminal.end()
  expect(await terminal.isBusy()).toBe(false)
})

test('a flood of output waits for the page to draw it', () => {
  const { terminal, shells, on } = setup()
  terminal.start(SIZE)
  const [{ pty, say }] = shells as [ReturnType<typeof fakeShell>]
  say('x'.repeat(100_000))
  expect(pty.pause).not.toHaveBeenCalled()
  say('x')
  expect(pty.pause).toHaveBeenCalledTimes(1)
  expect(on.data).toHaveBeenCalledTimes(2)
  terminal.drawn(1)
  expect(pty.resume).toHaveBeenCalledTimes(1)
  expect(() => terminal.drawn(-1)).toThrow()

  // What the old shell still owed doesn't hold up the new one.
  terminal.start(SIZE)
  shells[1]!.say('x')
  expect(shells[1]!.pty.pause).not.toHaveBeenCalled()
})

test('a shell that cannot start leaves nothing running', () => {
  const { terminal, spawn } = setup()
  spawn.mockImplementationOnce(() => {
    throw new Error('posix_spawnp failed.')
  })
  expect(() => terminal.start(SIZE)).toThrow('posix_spawnp failed.')
  expect(terminal.isRunning()).toBe(false)
})

test('the shell and what it starts with', () => {
  expect(shellPath({ SHELL: '/bin/bash' })).toBe('/bin/bash')
  expect(shellPath({ SHELL: '/no/such/shell' })).toBe('/bin/zsh')
  expect(shellPath({})).toBe('/bin/zsh')

  expect(shellEnv({ HOME: '/Users/me', TERM_PROGRAM: 'Apple_Terminal' })).toEqual({
    HOME: '/Users/me',
    LANG: 'en_US.UTF-8',
    COLORTERM: 'truecolor',
    TERM_PROGRAM: 'RIIV'
  })
  expect(shellEnv({ LANG: 'th_TH.UTF-8' })).toMatchObject({ LANG: 'th_TH.UTF-8' })
  expect(shellEnv({ LC_ALL: 'de_DE.UTF-8' })).not.toHaveProperty('LANG')
})

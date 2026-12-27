import { expect, test, vi } from 'vitest'
import { createChecker } from '../src/main/checker'

/** A check that finishes only when told to. */
function setup() {
  const finish: (() => void)[] = []
  const check = vi.fn(() => new Promise<void>((resolve) => finish.push(resolve)))
  let time = 0
  const checker = createChecker(check, () => time)
  return {
    check,
    checker,
    wait: (ms: number) => (time += ms),
    finishNext: async () => {
      finish.shift()!()
      await new Promise((resolve) => setImmediate(resolve))
    }
  }
}

test('requests during a check add up to one more check', async () => {
  const { check, checker, finishNext } = setup()
  checker.request()
  checker.request()
  checker.request()
  expect(check).toHaveBeenCalledTimes(1)
  await finishNext()
  expect(check).toHaveBeenCalledTimes(2)
  await finishNext()
  expect(check).toHaveBeenCalledTimes(2)
})

test('focus checks at most every 10 seconds, a request always does', async () => {
  const { check, checker, wait, finishNext } = setup()
  checker.focus()
  await finishNext()
  wait(9_999)
  checker.focus()
  expect(check).toHaveBeenCalledTimes(1)
  wait(1)
  checker.focus()
  expect(check).toHaveBeenCalledTimes(2)
  await finishNext()
  checker.request()
  expect(check).toHaveBeenCalledTimes(3)
})

test('a check that fails does not block the next one', async () => {
  const check = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined)
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const checker = createChecker(check)
  checker.request()
  await new Promise((resolve) => setImmediate(resolve))
  checker.request()
  expect(check).toHaveBeenCalledTimes(2)
  expect(log).toHaveBeenCalledOnce()
  log.mockRestore()
})

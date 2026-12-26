const FOCUS_INTERVAL = 10_000

/** Runs one check at a time. Requests during a check add up to one more. */
export function createChecker(check: () => Promise<void>, now: () => number = Date.now) {
  let running = false
  let queued = false
  let last = -Infinity

  async function run(): Promise<void> {
    running = true
    do {
      queued = false
      last = now()
      await check().catch((error) => console.error('Check failed', error))
    } while (queued)
    running = false
  }

  function request(): void {
    if (running) queued = true
    else void run()
  }

  return {
    request,
    /** For window focus, which can come often. */
    focus(): void {
      if (now() - last >= FOCUS_INTERVAL) request()
    }
  }
}

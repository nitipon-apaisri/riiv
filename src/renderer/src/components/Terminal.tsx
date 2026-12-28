import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal as Xterm, type ITheme } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { toggleTerminal, useStore } from '../store'
import { Button } from './Dialog'
import { Icon } from './Icon'

/** xterm.js reads only hex, which these tokens are. The 16 colors of programs are its own. */
function theme(): ITheme {
  const style = getComputedStyle(document.documentElement)
  const [window, text, mark] = ['--window', '--text', '--mark'].map((name) =>
    style.getPropertyValue(name).trim()
  )
  return {
    // See-through. The color still counts for the contrast of the text.
    background: `${window}00`,
    foreground: text,
    cursor: mark,
    cursorAccent: window,
    selectionBackground: `${text}33`
  }
}

function show(term: Xterm): void {
  term.focus()
  // Not always on: it keeps xterm.js from reading emoji and accents that are picked from a menu.
  void window.api.hasScreenReader().then((isOn) => (term.options.screenReaderMode = isOn))
}

/** The user's shell. It is shown once and then only hidden, so the shell stays. */
export function Terminal() {
  const isShown = useStore((state) => state.terminal === 'shown')
  const panel = useRef<HTMLElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const restart = useRef<HTMLButtonElement>(null)
  const xterm = useRef<Xterm>(null)
  /** Why there is no shell. */
  const [ended, setEnded] = useState<string | null>(null)

  async function start(): Promise<void> {
    const { cols, rows } = xterm.current!
    const problem = await window.api
      .startTerminal({ cols, rows })
      .catch(() => "Couldn't start the shell")
    if (problem) setEnded(problem)
  }

  useEffect(() => {
    const element = host.current!
    const term = new Xterm({
      allowTransparency: true,
      cursorBlink: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      fontSize: 13,
      // The only other weight that comes with the app.
      fontWeightBold: 500,
      lineHeight: 1.2,
      // A program that prints a link gets no window of its own to ask about it.
      linkHandler: { activate: () => {} },
      minimumContrastRatio: 4.5,
      scrollback: 5000,
      theme: theme()
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    // The shortcut that hides the panel. The keyboard could not leave it otherwise.
    term.attachCustomKeyEventHandler((event) => !(event.ctrlKey && event.code === 'Backquote'))
    // The only way into the shell: what is typed, pasted or answered by xterm.js.
    term.onData((data) => void window.api.writeTerminal(data).catch(() => {}))
    term.onResize((size) => void window.api.resizeTerminal(size).catch(() => {}))
    window.api.onTerminalData((data) =>
      term.write(data, () => void window.api.terminalDrawn(data.length))
    )
    window.api.onTerminalExit(() => setEnded('Session ended'))

    async function open(): Promise<void> {
      // Measured with another font, the letters would not fit their cells.
      await Promise.all(
        [400, 500].map((weight) => document.fonts.load(`${weight} 13px 'JetBrains Mono'`))
      )
      term.open(element)
      xterm.current = term
      // Also for zoom and for the window. It has no size while it is hidden.
      new ResizeObserver(() => element.clientHeight > 0 && fit.fit()).observe(element)
      fit.fit()
      show(term)
      await start()
    }
    void open()
    new MutationObserver(() => (term.options.theme = theme())).observe(document.documentElement, {
      attributeFilter: ['data-tone']
    })
  }, [])

  // Before the browser takes the keyboard away from what is hidden.
  useLayoutEffect(() => {
    if (isShown && restart.current) restart.current.focus()
    else if (isShown && xterm.current) show(xterm.current)
    else if (panel.current!.contains(document.activeElement)) {
      document.getElementById('terminal-button')?.focus()
    }
  }, [isShown])

  // The keyboard is of no use in a terminal without a shell.
  useEffect(() => {
    if (ended && panel.current!.contains(document.activeElement)) restart.current!.focus()
  }, [ended])

  return (
    <section
      ref={panel}
      aria-label="Terminal"
      className={`h-56 max-h-1/2 flex-none flex-col rounded-xl bg-card pt-2 pr-2 ${
        isShown ? 'flex' : 'hidden'
      }`}
    >
      <div className="flex h-8 flex-none items-center justify-between pl-5.5">
        <h2 className="font-semibold">Terminal</h2>
        <button
          type="button"
          aria-label="Hide terminal"
          title="Hide (⌃`)"
          onClick={toggleTerminal}
          className="grid size-7 place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <Icon name="minus" />
        </button>
      </div>
      <div ref={host} className="mt-1 mb-3 ml-5.5 min-h-0 flex-1 overflow-hidden" />
      {ended && (
        <div className="flex flex-none items-center gap-3 pb-3 pl-5.5">
          <span role="status" className="min-w-0 text-muted-foreground wrap-anywhere">
            {ended}
          </span>
          <Button
            ref={restart}
            className="flex-none bg-secondary"
            onClick={() => {
              setEnded(null)
              xterm.current!.reset()
              xterm.current!.focus()
              void start()
            }}
          >
            Restart
          </Button>
        </div>
      )}
    </section>
  )
}

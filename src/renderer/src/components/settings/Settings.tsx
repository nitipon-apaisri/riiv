import { useEffect, type KeyboardEvent } from 'react'
import { useStore, type Section } from '../../store'
import { Icon } from '../Icon'
import { Appearance } from './Appearance'
import { Backup } from './Backup'
import { WhatsNew } from './WhatsNew'
import { Window } from './Window'

const SECTIONS: [Section, string][] = [
  ['appearance', 'Appearance'],
  ['window', 'Window'],
  ['backup', 'Backup'],
  ['news', 'What’s new']
]
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }

/** The sidebar. A row above the page when there is no room beside it. */
export function Sections() {
  const section = useStore((s) => s.section)

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const step = STEPS[event.key]
    if (!step) return
    event.preventDefault()
    const tabs = [...event.currentTarget.querySelectorAll('button')]
    const next = tabs.findIndex((tab) => tab.ariaSelected === 'true') + step
    tabs.at(next % tabs.length)!.focus()
    tabs.at(next % tabs.length)!.click()
  }

  return (
    <aside className="flex w-56 flex-none flex-col gap-2 rounded-xl bg-card p-2 max-md:w-auto max-md:flex-row max-md:items-center">
      <h1 className="px-2 pt-1.5 text-[15px] font-semibold max-md:pt-0">Settings</h1>
      <div
        role="tablist"
        aria-label="Settings"
        aria-orientation="vertical"
        onKeyDown={onKeyDown}
        className="flex flex-col gap-0.5 max-md:flex-row"
      >
        {SECTIONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`settings-${id}`}
            aria-selected={id === section}
            aria-controls="settings-page"
            tabIndex={id === section ? 0 : -1}
            onClick={() => useStore.setState({ section: id, notice: '' })}
            className="flex h-8.5 items-center gap-2.5 rounded-lg px-2 font-medium text-muted-foreground hover:bg-accent aria-selected:bg-secondary aria-selected:text-foreground"
          >
            <Icon name={id} />
            {label}
          </button>
        ))}
      </div>
    </aside>
  )
}

export function Settings() {
  const section = useStore((s) => s.section)
  useEffect(
    () => () => {
      // The close button is gone with the page.
      if (document.activeElement === document.body) document.querySelector('main')?.focus()
    },
    []
  )
  return (
    <div className="flex gap-4 px-3 pt-2">
      <div
        role="tabpanel"
        id="settings-page"
        aria-labelledby={`settings-${section}`}
        className="max-w-160 min-w-0 flex-1"
      >
        {section === 'appearance' && <Appearance />}
        {section === 'window' && <Window />}
        {section === 'backup' && <Backup />}
        {section === 'news' && <WhatsNew />}
      </div>
      <button
        type="button"
        aria-label="Close settings"
        title="Close settings"
        onClick={() => useStore.setState({ view: 'list' })}
        className="sticky top-0 ml-auto grid size-8 flex-none place-items-center rounded-lg hover:bg-accent"
      >
        <Icon name="close" />
      </button>
    </div>
  )
}

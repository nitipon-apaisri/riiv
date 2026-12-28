import { useSyncExternalStore, type ComponentProps } from 'react'
import { changeLook, toggleTerminal, useStore } from '../store'
import { Icon } from './Icon'

const dark = matchMedia('(prefers-color-scheme: dark)')
const onThemeChange = (listener: () => void) => {
  dark.addEventListener('change', listener)
  return () => dark.removeEventListener('change', listener)
}

function RailButton({
  label,
  title = label,
  ...props
}: { label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      className="grid size-9 place-items-center rounded-[10px] hover:bg-accent aria-pressed:bg-secondary aria-[current=page]:bg-secondary in-data-[glass=true]:aria-pressed:bg-card in-data-[glass=true]:aria-[current=page]:bg-card"
      {...props}
    />
  )
}

export function Rail() {
  const inSettings = useStore((state) => state.view === 'settings')
  const hasTerminal = useStore((state) => state.terminal === 'shown')
  const other = useSyncExternalStore(onThemeChange, () => dark.matches) ? 'light' : 'dark'
  return (
    <nav
      aria-label="Main"
      className="flex w-12.5 flex-none flex-col items-center gap-2 pt-1 pb-0.5"
    >
      <RailButton
        label="My list"
        aria-current={inSettings ? undefined : 'page'}
        onClick={() => useStore.setState({ view: 'list', tab: 'all', query: '' })}
      >
        <Icon name="list" size={18} />
      </RailButton>
      <div className="flex-1" />
      <RailButton
        id="terminal-button"
        label="Terminal"
        title="Terminal (⌃`)"
        aria-keyshortcuts="Control+`"
        aria-pressed={hasTerminal}
        onClick={toggleTerminal}
      >
        <Icon name="terminal" size={18} />
      </RailButton>
      <RailButton label={`Switch to ${other} theme`} onClick={() => changeLook({ theme: other })}>
        <Icon name={other === 'light' ? 'sun' : 'moon'} size={18} />
      </RailButton>
      <RailButton
        label="Settings"
        aria-pressed={inSettings}
        onClick={() => useStore.setState({ view: inSettings ? 'list' : 'settings', notice: '' })}
      >
        <Icon name="settings" size={18} />
      </RailButton>
    </nav>
  )
}

import { useSyncExternalStore, type ComponentProps } from 'react'
import { changeLook, useStore } from '../store'
import { Icon } from './Icon'

const dark = matchMedia('(prefers-color-scheme: dark)')
const onThemeChange = (listener: () => void) => {
  dark.addEventListener('change', listener)
  return () => dark.removeEventListener('change', listener)
}

function RailButton({ label, ...props }: { label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-9 place-items-center rounded-[10px] hover:bg-accent aria-[current=page]:bg-secondary in-data-[glass=true]:aria-[current=page]:bg-card"
      {...props}
    />
  )
}

export function Rail() {
  const checking = useStore((state) => state.checking)
  const view = useStore((state) => state.view)
  const other = useSyncExternalStore(onThemeChange, () => dark.matches) ? 'light' : 'dark'
  return (
    <nav
      aria-label="Main"
      className="flex w-12.5 flex-none flex-col items-center gap-2 pt-1 pb-0.5"
    >
      <RailButton
        label="My list"
        aria-current={view === 'list' ? 'page' : undefined}
        onClick={() => useStore.setState({ view: 'list', tab: 'all', query: '' })}
      >
        <Icon name="list" size={18} />
      </RailButton>
      <RailButton
        label="Add to my list"
        onClick={() => useStore.setState({ form: { kind: 'choice' } })}
      >
        <Icon name="add" size={18} />
      </RailButton>
      <RailButton label="Check again" onClick={() => void window.api.check()}>
        <Icon
          name="refresh"
          size={18}
          className={checking ? 'animate-spin motion-reduce:animate-none' : ''}
        />
      </RailButton>
      <div className="flex-1" />
      <RailButton label={`Switch to ${other} theme`} onClick={() => changeLook({ theme: other })}>
        <Icon name={other === 'light' ? 'sun' : 'moon'} size={18} />
      </RailButton>
      <RailButton
        label="Settings"
        aria-current={view === 'settings' ? 'page' : undefined}
        onClick={() => useStore.setState({ view: 'settings', notice: '' })}
      >
        <Icon name="settings" size={18} />
      </RailButton>
    </nav>
  )
}

import { useRef, type ComponentProps } from 'react'
import { useStore } from '../store'
import { Icon } from './Icon'

/** The round button over the list, and its menu, which the browser opens and closes. */
export function AddMenu() {
  const menu = useRef<HTMLDivElement>(null)
  const items: [ComponentProps<typeof Icon>, string, () => void][] = [
    [{ name: 'app' }, 'Add app', () => useStore.setState({ form: { kind: 'item', id: null } })],
    [{ name: 'search' }, 'Scan this Mac', () => useStore.setState({ form: { kind: 'scan' } })],
    [
      { name: 'category' },
      'Add category',
      () => useStore.setState({ form: { kind: 'category', id: null } })
    ],
    [
      { name: 'guide', size: 18 },
      'Getting started',
      () => useStore.setState({ form: { kind: 'guide' } })
    ]
  ]
  return (
    <>
      <button
        type="button"
        popoverTarget="add-menu"
        aria-label="Add and more"
        title="Add and more"
        className="absolute right-5 bottom-5 z-10 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:brightness-105 focus-visible:brightness-115 [&:has(+:popover-open)>svg]:rotate-45"
      >
        {/* Turns into a cross while the menu is open. */}
        <Icon
          name="add"
          size={18}
          className="ease-out motion-safe:transition-transform motion-safe:duration-150"
        />
      </button>
      <div
        ref={menu}
        id="add-menu"
        popover="auto"
        // Grows out of the button, and shrinks back into it.
        className="my-2 w-44 origin-bottom-right translate-y-1 scale-90 flex-col rounded-[10px] border border-border bg-popover p-1 text-foreground opacity-0 shadow-lg ease-out [position-area:top_span-left] open:flex open:translate-y-0 open:scale-100 open:opacity-100 motion-safe:transition-[opacity,scale,translate,display,overlay] motion-safe:transition-discrete motion-safe:duration-150 starting:open:translate-y-1 starting:open:scale-90 starting:open:opacity-0"
      >
        {items.map(([icon, label, act], index) => (
          <button
            key={index}
            type="button"
            onClick={() => {
              // Closed first, so a form gives the keyboard back to the round button.
              menu.current?.hidePopover()
              act()
            }}
            className={`flex h-8 items-center gap-2.5 rounded-[7px] px-2 text-left font-medium hover:bg-secondary ${
              index === 3 ? 'mt-1' : ''
            }`}
          >
            <span className="grid size-4.5 place-items-center text-muted-foreground">
              <Icon {...icon} />
            </span>
            {label}
          </button>
        ))}
      </div>
    </>
  )
}

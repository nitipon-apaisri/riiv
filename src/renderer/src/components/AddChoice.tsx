import { useStore } from '../store'
import { closeForm, Dialog } from './Dialog'
import { Icon } from './Icon'

const CHOICES = [
  { kind: 'category', label: 'Category', hint: 'A new group for your list' },
  { kind: 'item', label: 'App', hint: 'Or a command-line tool' }
] as const

/** The first step of adding: what it is. */
export function AddChoice() {
  return (
    <Dialog title="What do you want to add?">
      <div className="grid grid-cols-2 gap-3">
        {CHOICES.map(({ kind, label, hint }, index) => (
          <button
            key={kind}
            type="button"
            data-focus={index === 0 ? true : undefined}
            aria-label={label}
            aria-describedby={`add-${kind}`}
            onClick={() => {
              // Closed first, so the next form gives the keyboard back to the rail.
              closeForm()
              useStore.setState({ form: { kind, id: null } })
            }}
            className="flex flex-col gap-0.5 rounded-lg bg-accent p-3 text-left hover:bg-secondary"
          >
            <span className="font-semibold">{label}</span>
            <span id={`add-${kind}`} className="text-[12px] text-muted-foreground">
              {hint}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Close"
        title="Close"
        onClick={() => closeForm()}
        className="absolute top-4 right-4 grid size-7 place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <Icon name="close" />
      </button>
    </Dialog>
  )
}

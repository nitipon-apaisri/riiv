import { useId, useState, type ComponentProps, type MouseEvent } from 'react'
import type { Problem } from '@shared/api'
import type { Item } from '@shared/catalog.schema'
import { linkOf } from '@shared/link'
import type { Layout } from '@shared/look'
import { glide } from '../glide'
import { SOURCES, STATES } from '../lib/list'
import { useStore } from '../store'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

const LINE = 'relative after:absolute after:rounded-full after:bg-ring'
const ACROSS = `${LINE} after:inset-x-2.5 after:h-0.5`
const UPRIGHT = `${LINE} after:inset-y-2 after:w-0.5`
/** A line where a dragged row or category would go. */
export const MARKS = {
  above: `${ACROSS} after:-top-px`,
  below: `${ACROSS} after:-bottom-px`,
  left: `${UPRIGHT} after:-left-1`,
  right: `${UPRIGHT} after:-right-1`
}

/** The rows of one category, in each layout. */
export const ROWS: Record<Layout, string> = {
  list: '',
  cards: 'grid grid-cols-[repeat(auto-fill,minmax(min(13.75rem,100%),1fr))] gap-2',
  'icon-grid': 'grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1',
  table: ''
}

/**
 * The columns of the table: logo, name, description, status, source, buttons. With less room the
 * description goes first, then the source. Fixed widths, so they line up across categories.
 */
const columns = (badges: boolean): string =>
  `grid items-center gap-x-3 pr-1.5 pl-2 grid-cols-[1.5rem_minmax(0,1fr)_3rem_5.25rem] ${
    badges
      ? '@xl:grid-cols-[1.5rem_minmax(0,1fr)_3rem_7.5rem_5.25rem] @3xl:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1.3fr)_3rem_7.5rem_5.25rem]'
      : '@3xl:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1.3fr)_3rem_5.25rem]'
  }`
const FROM_XL = '@max-xl:sr-only'
const FROM_3XL = '@max-3xl:sr-only'

/** The titles of the table's columns. The rows say the same to screen readers in words. */
export function TableHead() {
  const badges = useStore((s) => s.look.badges)
  return (
    <div
      aria-hidden="true"
      className={`${columns(badges)} relative h-7 text-[12px] text-muted-foreground`}
    >
      <span className="col-start-2">Name</span>
      <span className={FROM_3XL}>Description</span>
      <span className="text-center">Status</span>
      {badges && <span className={FROM_XL}>Source</span>}
    </div>
  )
}

const ROW: Record<Exclude<Layout, 'table'>, string> = {
  list: 'flex min-h-12 items-center gap-3 rounded-[9px] pr-1.5 pl-2 hover:bg-accent',
  cards: 'flex min-h-29.5 flex-col gap-3 rounded-[10px] bg-accent p-3.5 hover:bg-secondary',
  'icon-grid':
    'flex flex-col items-center gap-2 rounded-[10px] px-1 pt-2.5 pb-2 hover:bg-accent has-[:popover-open]:bg-accent'
}
/** The logo and its mark are drawn at 32 px, then scaled together. */
const LOGO: Record<Layout, string> = {
  list: '',
  cards: 'self-start [zoom:1.25]',
  'icon-grid': '[zoom:1.5]',
  table: '[zoom:0.75]'
}
const ACTIONS: Record<Layout, string> = {
  list: '',
  cards: 'absolute top-2.5 right-2.5',
  'icon-grid': 'absolute top-0.5 left-0.5',
  table: 'justify-end'
}

/** Our own type, so text or files from elsewhere can't be dropped on a category. */
export const DRAG_TYPE = 'application/x-mac-in-time-item'

/** At the top right of the logo. A missing app has none. */
export function Mark({
  state,
  isNew
}: {
  state: 'installed' | 'error' | 'checking'
  isNew: boolean
}) {
  const look = {
    // The fade is for a change, not for a row that comes back from a search.
    installed: `-top-px -right-px size-2.5 bg-installed ${isNew ? 'motion-safe:animate-fade' : ''}`,
    error: '-top-0.75 -right-0.75 size-3.5 bg-muted-foreground text-background',
    checking: '-top-0.75 -right-0.75 size-3.5 text-ring'
  }[state]
  return (
    <span title={STATES[state]} className={`absolute grid place-items-center rounded-full ${look}`}>
      {state === 'error' && <Icon name="alert" strokeWidth={2.8} className="size-2.5" />}
      {state === 'checking' && (
        <Icon name="checking" strokeWidth={2.4} className="size-3.25 motion-safe:animate-spin" />
      )}
      <span className="sr-only">{STATES[state]}</span>
    </span>
  )
}
/** Cuts room for the mark out of the logo, so no logo color touches it, on any background. */
export const CUT = {
  installed: '[mask:radial-gradient(circle_at_28px_4px,transparent_7px,black_7.5px)]',
  error: '[mask:radial-gradient(circle_at_28px_4px,transparent_9px,black_9.5px)]',
  checking: '[mask:radial-gradient(circle_at_28px_4px,transparent_9px,black_9.5px)]',
  missing: ''
}

const BADGE =
  'relative h-4.5 flex-none items-center rounded-md bg-secondary px-1.25 text-[11px] font-medium text-muted-foreground'
/** `focus-within` doesn't count a button in an open menu, so that has its own rule. */
const IN_USE =
  'group-focus-within:opacity-100 group-hover:opacity-100 group-has-[:popover-open]:opacity-100'
/** Less strong until the row is used. Increase Contrast shows a word instead. */
const FADED = `opacity-60 ${IN_USE} contrast-more:opacity-100`

const TEXT: Record<Exclude<Layout, 'table'>, string> = {
  list: 'flex-1',
  cards: 'gap-0.5',
  'icon-grid': 'w-full items-center'
}

/** One place back or forward, for an arrow key. Left and right only count where rows sit side by side. */
export function stepOf(key: string, sideways: boolean): -1 | 1 | undefined {
  if (key === 'ArrowUp' || (sideways && key === 'ArrowLeft')) return -1
  if (key === 'ArrowDown' || (sideways && key === 'ArrowRight')) return 1
  return undefined
}

function SourceIcon({ source }: { source: keyof typeof SOURCES }) {
  return (
    <Icon
      name={source}
      strokeWidth={1.7}
      className={`size-3 ${source === 'system' ? 'fill-current stroke-0' : ''}`}
    />
  )
}

const ICON_BUTTON =
  'grid size-7 flex-none place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground'

function RowButton({
  label,
  ...props
}: { label: string; 'data-hide'?: boolean } & ComponentProps<'button'>) {
  return <button type="button" aria-label={label} className={ICON_BUTTON} {...props} />
}

/** One line of the menu. A click also closes it. */
function MenuButton({
  icon,
  label,
  children,
  ...props
}: { icon: ComponentProps<typeof Icon>['name']; label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      popoverTargetAction="hide"
      className="flex h-7 items-center gap-2 rounded-[7px] px-2 text-[12px] font-medium hover:bg-secondary"
      {...props}
    >
      <Icon name={icon} className="text-muted-foreground" />
      {children}
    </button>
  )
}

/** The icon grid has room for one button, so the rest is in a menu, which the browser opens and closes. */
function RowMenu({
  item,
  link,
  canMove,
  onOpen,
  onEdit
}: {
  item: Item
  link: string | undefined
  canMove: boolean
  onOpen: () => void
  onEdit: (form?: { focus: 'link' }) => void
}) {
  const id = useId()
  return (
    <>
      <button
        type="button"
        data-hide
        id={`edit-${item.id}`}
        popoverTarget={id}
        aria-label={`More for ${item.name}`}
        title={canMove ? 'More (⌥← and ⌥→ move it)' : 'More'}
        aria-keyshortcuts={canMove ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
        className="grid size-6 place-items-center rounded-[7px] text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <Icon name="more" strokeWidth={2.4} />
      </button>
      <div
        id={id}
        popover="auto"
        // Without it, the tooltip of the app shows here too.
        title=""
        className="my-1 w-36 flex-col rounded-[10px] border border-border bg-popover p-1 text-foreground shadow-lg [position-area:bottom_span-right] [position-try-fallbacks:flip-block,flip-inline,flip-block_flip-inline] open:flex"
      >
        {link ? (
          <MenuButton
            popoverTarget={id}
            icon="open"
            label={`Open the site for ${item.name}`}
            title={link}
            onClick={onOpen}
          >
            Open the site
          </MenuButton>
        ) : (
          <MenuButton
            popoverTarget={id}
            icon="plus"
            label={`Add a link for ${item.name}`}
            onClick={() => onEdit({ focus: 'link' })}
          >
            Add link
          </MenuButton>
        )}
        <MenuButton
          popoverTarget={id}
          icon="pencil"
          label={`Edit ${item.name}`}
          onClick={() => onEdit()}
        >
          Edit
        </MenuButton>
        <MenuButton
          popoverTarget={id}
          icon="hide"
          label={`Hide ${item.name}`}
          onClick={(event) => void hide(event, item, true)}
        >
          Hide
        </MenuButton>
      </div>
    </>
  )
}

type Props = {
  item: Item
  /** Where a line shows that a dragged row would go. */
  mark?: keyof typeof MARKS
  /** One place up or down. Missing while the list is sorted. */
  onMove?: (step: -1 | 1) => void
  /** In the Hidden section, where a row can only be shown again. */
  hidden?: boolean
}

/** Moves a row out of view, or back into it. */
async function hide(event: MouseEvent<HTMLElement>, item: Item, hidden: boolean): Promise<void> {
  const row = event.currentTarget.closest('li')!
  const next = row.nextElementSibling ?? row.previousElementSibling
  // A press of Return or Space has no click count.
  const byKeyboard = event.detail === 0
  try {
    const saved = await window.api.hideItem(item.id, hidden)
    const moved = `${item.name} is ${hidden ? 'hidden' : 'shown again'}`
    glide(() => useStore.setState({ ...saved, moved, problem: null }))
    // The row took the keyboard with it, so the next one gets it.
    if (byKeyboard) {
      const button = next?.querySelector<HTMLElement>('[data-hide]')
      const field = document.querySelector<HTMLElement>('dialog [data-focus]')
      ;(button ?? field ?? document.querySelector('main'))?.focus()
    }
  } catch {
    useStore.setState({
      problem: `Couldn't ${hidden ? 'hide' : 'show'} this app. Try again.`
    })
  }
}

/** For an item in a list of hidden ones. */
export function ShowButton({ item }: { item: Item }) {
  return (
    <button
      type="button"
      data-hide
      aria-label={`Show ${item.name}`}
      title="Show"
      onClick={(event) => void hide(event, item, false)}
      className={ICON_BUTTON}
    >
      <Icon name="show" />
    </button>
  )
}

export function ItemRow({ item, mark, onMove, hidden = false }: Props) {
  const status = useStore((s) => s.statuses[item.id])
  const link = useStore((s) => linkOf(item, s.links))
  const { badges, marks, ...look } = useStore((s) => s.look)
  const layout = hidden ? 'list' : look.layout
  const isTable = layout === 'table'
  const isGrid = layout === 'icon-grid'
  const state = status?.state ?? 'checking'
  const [first] = useState(state)
  const faded = state === 'missing' ? FADED : ''
  const about = status?.error ?? item.description
  // The table has columns for both. The icon grid has no room for the source.
  const hasMark = marks && !isTable
  const hasBadge = badges && !isTable && !isGrid
  const appPath = status?.path?.endsWith('.app') ? status.path : undefined
  const edit = (form: { focus?: 'link'; problem?: Problem } = {}) =>
    useStore.setState({ form: { kind: 'item', id: item.id, ...form } })

  async function open(): Promise<void> {
    const error = await window.api.openLink(item.id).catch(() => "Couldn't open this link")
    if (error) edit({ focus: 'link', problem: { error, field: 'link' } })
  }

  const missing = state === 'missing' ? STATES.missing : undefined
  const tooltip = isGrid ? [`${item.name}: ${about}`, missing].filter(Boolean).join('\n') : missing

  return (
    <li
      data-glide={item.id}
      draggable={!hidden}
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, item.id)
        event.dataTransfer.effectAllowed = 'move'
        useStore.setState({ problem: null })
      }}
      onKeyDown={(event) => {
        const step = event.altKey && stepOf(event.key, layout === 'cards' || isGrid)
        if (!onMove || !step) return
        event.preventDefault()
        onMove(step)
      }}
      title={tooltip}
      className={`${mark ? MARKS[mark] : ''} group relative break-inside-avoid ${
        isTable
          ? `${columns(badges)} min-h-9 border-t border-border first:border-t-0 hover:bg-accent`
          : ROW[layout]
      }`}
    >
      <span className={`relative flex-none ${LOGO[layout]} ${faded}`}>
        <span className={`grid size-8 place-items-center ${hasMark ? CUT[state] : ''}`}>
          <ItemIcon item={item} appPath={appPath} />
        </span>
        {state !== 'missing' &&
          !isTable &&
          (hasMark ? (
            <Mark state={state} isNew={first !== 'installed'} />
          ) : (
            <span className="sr-only">{STATES[state]}</span>
          ))}
      </span>
      <span className={isTable ? 'contents' : `flex min-w-0 flex-col ${TEXT[layout]} ${faded}`}>
        <span
          className={`flex min-w-0 items-center gap-1.75 ${isTable ? faded : ''} ${
            isGrid ? 'min-h-8 flex-col justify-start' : ''
          }`}
        >
          <span
            className={`font-medium ${
              isGrid
                ? 'line-clamp-2 text-center text-[12px] leading-4 text-balance wrap-anywhere'
                : 'truncate'
            }`}
          >
            {item.name}
          </span>
          {status?.source && !hasBadge && !isTable && (
            <span className="relative">
              <span className="sr-only">{SOURCES[status.source]}</span>
            </span>
          )}
          {status?.source && hasBadge && (
            <span title={SOURCES[status.source]} className={`flex ${BADGE}`}>
              <SourceIcon source={status.source} />
              <span className="sr-only">{SOURCES[status.source]}</span>
            </span>
          )}
          {state === 'missing' && !isTable && (
            <>
              <span className="relative contrast-more:hidden">
                <span className="sr-only">{STATES.missing}</span>
              </span>
              <span className={`hidden contrast-more:flex ${BADGE}`}>Missing</span>
            </>
          )}
        </span>
        <span
          className={`text-[12px] leading-4 text-muted-foreground ${
            isGrid ? 'sr-only' : layout === 'cards' ? 'wrap-anywhere' : 'truncate'
          } ${isTable ? `${FROM_3XL} ${faded}` : ''}`}
        >
          {about}
        </span>
      </span>
      {isTable && (
        <>
          <span
            className="relative grid h-4 place-items-center"
            title={status?.error ?? STATES[state]}
          >
            {state === 'installed' && <span className="size-2.5 rounded-full bg-installed" />}
            {state === 'missing' && (
              <span className="size-2.5 rounded-full border-[1.5px] border-muted-foreground" />
            )}
            {state === 'error' && <Icon name="alert" strokeWidth={2.4} className="size-3.5" />}
            {state === 'checking' && (
              <Icon name="checking" className="size-3.5 text-ring motion-safe:animate-spin" />
            )}
            <span className="sr-only">{STATES[state]}</span>
          </span>
          <span
            className={`flex items-center gap-1.75 whitespace-nowrap text-muted-foreground ${
              badges ? FROM_XL : 'sr-only'
            }`}
          >
            {status?.source && (
              <>
                <SourceIcon source={status.source} />
                {SOURCES[status.source]}
              </>
            )}
          </span>
        </>
      )}
      {hidden ? (
        <ShowButton item={item} />
      ) : (
        <span className={`flex flex-none opacity-0 ${IN_USE} ${ACTIONS[layout]}`}>
          {isGrid ? (
            <RowMenu
              item={item}
              link={link}
              canMove={!!onMove}
              onOpen={() => void open()}
              onEdit={edit}
            />
          ) : (
            <>
              <RowButton
                data-hide
                label={`Hide ${item.name}`}
                title="Hide"
                onClick={(event) => void hide(event, item, true)}
              >
                <Icon name="hide" />
              </RowButton>
              <RowButton
                id={`edit-${item.id}`}
                label={`Edit ${item.name}`}
                title={onMove ? 'Edit (⌥↑ and ⌥↓ move it)' : 'Edit'}
                aria-keyshortcuts={onMove && 'Alt+ArrowUp Alt+ArrowDown'}
                onClick={() => edit()}
              >
                <Icon name="pencil" />
              </RowButton>
              {link ? (
                <RowButton
                  label={`Open the site for ${item.name}`}
                  title={link}
                  onClick={() => void open()}
                >
                  <Icon name="open" />
                </RowButton>
              ) : (
                <RowButton
                  label={`Add a link for ${item.name}`}
                  title="Add link"
                  onClick={() => edit({ focus: 'link' })}
                >
                  <Icon name="plus" />
                </RowButton>
              )}
            </>
          )}
        </span>
      )}
    </li>
  )
}

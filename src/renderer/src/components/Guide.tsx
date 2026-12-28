import { useState, type ReactNode } from 'react'
import { STATES } from '../lib/list'
import { useStore } from '../store'
import { Button, closeForm, Dialog } from './Dialog'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'
import { CUT, Mark } from './ItemRow'

// Not from the user's list, where any of them can be deleted.
const GIT = { id: 'git', name: 'Git', about: 'Version control' }
const DOCKER = {
  id: 'docker',
  name: 'Docker Desktop',
  about: 'Run containers locally'
}
const FIGMA = { id: 'figma', name: 'Figma', about: 'Interface design' }
const JETBRAINS = {
  id: 'jetbrains-toolbox',
  name: 'JetBrains Toolbox',
  about: 'The check took too long'
}

/** A row of the list, only to look at. */
function Row({
  app,
  state,
  pointedAt = false,
  children
}: {
  app: typeof GIT
  state: 'installed' | 'missing' | 'error'
  pointedAt?: boolean
  children: ReactNode
}) {
  const faded = state === 'missing' && !pointedAt ? 'opacity-60' : ''
  return (
    <div
      className={`flex h-12 items-center gap-3 rounded-[9px] px-2 ${pointedAt ? 'bg-secondary' : ''}`}
    >
      <span className={`relative flex-none ${faded}`}>
        <span className={`grid size-8 place-items-center ${CUT[state]}`}>
          <ItemIcon item={app} />
        </span>
        {state !== 'missing' && <Mark state={state} isNew={false} />}
      </span>
      <span className={`flex min-w-0 flex-1 flex-col ${faded}`}>
        <span className="font-medium">{app.name}</span>
        <span className="text-[12px] leading-4 text-muted-foreground">{app.about}</span>
      </span>
      {children}
    </div>
  )
}

const word = (state: keyof typeof STATES) => (
  <span className="text-[12px] text-muted-foreground">{STATES[state]}</span>
)
const hideAndEdit = (
  <span className="flex gap-3 pr-1.5 text-muted-foreground">
    <Icon name="hide" />
    <Icon name="pencil" />
  </span>
)

function ImportRow() {
  return (
    <div className="flex items-center gap-3 pt-1 text-foreground">
      <span className="flex-1">Do you have a list from before a reset?</span>
      <Button
        className="flex items-center gap-1.5 bg-secondary"
        onClick={() => {
          // Closed first, so the next form gives the keyboard back to the page.
          closeForm()
          useStore.setState({ form: { kind: 'import' } })
        }}
      >
        <Icon name="manual" />
        Import
      </Button>
    </div>
  )
}

function ManualLink() {
  const [failed, setFailed] = useState(false)
  return (
    <p>
      <button
        type="button"
        onClick={() => {
          setFailed(false)
          window.api.openManual().catch(() => setFailed(true))
        }}
        className="rounded-sm text-foreground underline underline-offset-2"
      >
        Read the full manual
      </button>
      {failed && <span role="alert"> Couldn’t open it. Try again.</span>}
    </p>
  )
}

const STEPS: { title: string; picture: ReactNode; text: ReactNode }[] = [
  {
    title: 'This is your list',
    picture: (
      <>
        <Row app={GIT} state="installed">
          {hideAndEdit}
        </Row>
        <Row app={DOCKER} state="installed">
          {hideAndEdit}
        </Row>
      </>
    ),
    text: (
      <>
        <p>
          It starts empty. Add your apps and tools with the plus at the bottom right. An app has to
          be on this Mac when you add it.
        </p>
        <ImportRow />
      </>
    )
  },
  {
    title: 'Install what’s missing',
    picture: (
      <>
        <div className="flex justify-center gap-0.5 pb-2.5 text-[12px] font-medium text-muted-foreground">
          <span className="px-3 py-1.25">All</span>
          <span className="rounded-[7px] bg-secondary px-3 py-1.25 text-foreground">Missing</span>
          <span className="px-3 py-1.25">Installed</span>
        </div>
        <Row app={FIGMA} state="missing" pointedAt>
          <span className="grid size-7 place-items-center rounded-[7px] bg-primary text-primary-foreground">
            <Icon name="open" />
          </span>
        </Row>
      </>
    ),
    text: (
      <>
        <p>
          Open <strong className="font-semibold text-foreground">Missing</strong>, point at an app
          and click the arrow. Its site opens in your browser, and you install the app from there.
        </p>
        <p>When you come back, the app checks again.</p>
      </>
    )
  },
  {
    title: 'What the marks mean',
    picture: (
      <>
        <Row app={GIT} state="installed">
          {word('installed')}
        </Row>
        <Row app={FIGMA} state="missing">
          {word('missing')}
        </Row>
        <Row app={JETBRAINS} state="error">
          {word('error')}
        </Row>
      </>
    ),
    text: (
      <>
        <p>
          A green dot means installed, and a faded app isn’t installed yet. With an exclamation
          mark, the reason is under the name.
        </p>
        <p>RIIV only looks at what’s installed. It sends nothing about your Mac.</p>
      </>
    )
  },
  {
    title: 'Before your next reset',
    picture: (
      <div className="flex items-center gap-3 px-2">
        <span className="grid size-8 flex-none place-items-center text-muted-foreground">
          <Icon name="settings" size={18} />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="font-medium">Settings, then Backup</span>
          <span className="text-[12px] leading-4 text-muted-foreground">
            Saves your list to a file
          </span>
        </span>
        <span className="flex h-8 items-center gap-1.5 rounded-lg bg-secondary px-3 font-semibold">
          <Icon name="export" />
          Export
        </span>
      </div>
    ),
    text: (
      <>
        <p>
          Export your list and keep the file somewhere the reset can’t reach, such as iCloud Drive.
          A reset erases the list in the app.
        </p>
        <ManualLink />
      </>
    )
  }
]

/** Four steps for a new user. Opens by itself on the first launch, then from the menus. */
export function Guide() {
  const [step, setStep] = useState(0)
  const { title, picture, text } = STEPS[step]!
  const isLast = step === STEPS.length - 1
  return (
    <Dialog title={title} note={`${step + 1} of ${STEPS.length}`} describedBy="guide-text">
      {/* Makes room for the text and buttons in a small window with a large zoom. */}
      <div
        inert
        className="flex h-40 flex-col justify-center rounded-[10px] bg-accent px-2 [@media(max-height:28rem)]:hidden"
      >
        {picture}
      </div>
      {/* As high as the longest step, so the buttons stay where they are. */}
      <div
        id="guide-text"
        aria-live="polite"
        className="flex min-h-28.5 flex-col gap-2 pt-3.5 pb-4 text-muted-foreground"
      >
        {text}
      </div>
      <div className="flex gap-1.5 border-t border-border pt-4">
        {!isLast && (
          <Button className="-ml-2.5" onClick={() => closeForm()}>
            Skip
          </Button>
        )}
        <span className="flex-1" />
        {step > 0 && (
          <Button
            onClick={() => {
              setStep(step - 1)
              // The first step has no Back, so the keyboard goes to Next.
              if (step === 1) document.querySelector<HTMLElement>('dialog [data-focus]')?.focus()
            }}
          >
            Back
          </Button>
        )}
        <Button primary data-focus onClick={() => (isLast ? closeForm() : setStep(step + 1))}>
          {isLast ? 'Done' : 'Next'}
        </Button>
      </div>
    </Dialog>
  )
}

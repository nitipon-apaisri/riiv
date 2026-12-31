import { useStore } from '../../store'
import { Icon } from '../Icon'
import { ActionButton, Row, Title } from './parts'

export function Backup() {
  const deleted = useStore((s) => s.deleted)
  const notice = useStore((s) => s.notice)

  async function run(action: () => Promise<void>, problem: string): Promise<void> {
    useStore.setState({ problem: null, notice: '' })
    await action().catch(() => useStore.setState({ problem }))
  }
  const addBuiltIn = () =>
    run(async () => {
      useStore.setState({ ...(await window.api.restoreItems()), notice: 'Added' })
      // The button is gone when none are left to add.
      document.querySelector('main')?.focus()
    }, 'Couldn’t add them. Try again.')

  return (
    <>
      <div className="flex items-baseline gap-3">
        <Title>Backup</Title>
        <span role="status" className="text-muted-foreground">
          {notice}
        </span>
      </div>
      <Row
        title="Export"
        hint="Saves your list, links and appearance to a file. Keep it somewhere a reset can’t reach, such as iCloud Drive."
      >
        <ActionButton onClick={() => useStore.setState({ form: { kind: 'export' }, notice: '' })}>
          <Icon name="export" />
          Export
        </ActionButton>
      </Row>
      <Row title="Import" hint="Replaces your list, links and appearance with the ones in a file">
        <ActionButton onClick={() => useStore.setState({ form: { kind: 'import' } })}>
          <Icon name="manual" />
          Import
        </ActionButton>
      </Row>
      {deleted > 0 && (
        <Row
          title="Built-in apps"
          hint={`Adds ${deleted} of the author’s picks that ${deleted === 1 ? 'isn’t' : 'aren’t'} on your list, with any you deleted`}
        >
          <ActionButton onClick={() => void addBuiltIn()}>Add</ActionButton>
        </Row>
      )}
    </>
  )
}

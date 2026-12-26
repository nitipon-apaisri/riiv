import { useStore } from '../../store'
import { ActionButton, Row, Title } from './parts'

export function Backup() {
  const deleted = useStore((s) => s.deleted)
  const notice = useStore((s) => s.notice)

  async function run(action: () => Promise<void>, problem: string): Promise<void> {
    useStore.setState({ problem: null, notice: '' })
    await action().catch(() => useStore.setState({ problem }))
  }
  const exportList = () =>
    run(async () => {
      const result = await window.api.exportList()
      if (!result) return
      if ('error' in result) useStore.setState({ problem: result.error })
      else useStore.setState({ notice: `Saved as ${result.name}` })
    }, "Couldn't save the file. Try another folder.")
  const restore = () =>
    run(async () => {
      useStore.setState({ ...(await window.api.restoreItems()), notice: 'Restored' })
      // The button is gone with the last deleted app.
      document.querySelector('main')?.focus()
    }, "Couldn't restore them. Try again.")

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
        <ActionButton onClick={() => void exportList()}>Export…</ActionButton>
      </Row>
      <Row title="Import" hint="Replaces your list, links and appearance with the ones in a file">
        <ActionButton onClick={() => useStore.setState({ form: { kind: 'import' } })}>
          Import…
        </ActionButton>
      </Row>
      {deleted > 0 && (
        <Row
          title="Restore deleted apps"
          hint={`Brings back ${deleted === 1 ? '1 built-in item' : `${deleted} built-in items`} you deleted`}
        >
          <ActionButton onClick={() => void restore()}>Restore</ActionButton>
        </Row>
      )}
    </>
  )
}

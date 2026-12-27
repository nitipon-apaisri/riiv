import { useState } from 'react'
import type { Problem } from '@shared/api'
import { Button, closeForm, Dialog, submit } from './Dialog'
import { Icon } from './Icon'

/** Asks before replacing everything, then lets the user choose the file. */
export function ImportForm() {
  const [problem, setProblem] = useState<Problem | null>(null)
  async function choose(): Promise<void> {
    const request = window.api.importList()
    setProblem(
      await submit(request.then((saved) => saved && { ...saved, notice: 'Imported your list' }))
    )
  }

  return (
    <Dialog title="Replace your list?" describedBy="import-warning">
      <p id="import-warning" className="pb-4 text-muted-foreground">
        The file replaces your list, links and appearance. Your current ones are kept in a backup
        file in the app’s data folder. Only import a file you trust, because its links replace the
        official ones.
      </p>
      {problem && (
        <p role="alert" className="flex gap-1.5 pb-4 text-[12px] leading-4">
          <Icon name="error" className="text-ring" />
          {problem.error}
        </p>
      )}
      <div className="flex justify-end gap-1.5">
        <Button data-focus onClick={() => closeForm()}>
          Cancel
        </Button>
        <Button primary onClick={() => void choose()}>
          Choose a file…
        </Button>
      </div>
    </Dialog>
  )
}

import { useRef, useState } from 'react'
import { Link } from 'react-router'

export function SettingsPage({ reset, canEdit }: { reset: () => boolean; canEdit: boolean }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const [result, setResult] = useState('')
  const resetTrigger = useRef<HTMLButtonElement>(null)

  function closeConfirmation() {
    setConfirmReset(false)
    resetTrigger.current?.focus()
  }

  function confirmDemoReset() {
    if (!reset()) {
      setResult('Reset was not applied. Check the editing-session warning.')
      return
    }
    setResult('Starter records restored in this tab. Reload keeps them if saving succeeded.')
    closeConfirmation()
  }

  return <>
    <div className="page-heading">
      <div><h1>Settings</h1><p>Workspace information</p></div>
    </div>
    <section className="panel incident-form">
      <h2>Assessment workspace</h2>
      <p>Nick · Fictional owner profile</p>
      <p>This prototype stores fictional incident, work-order and activity records in this browser. There are no live connections or account permissions.</p>
      <p>One tab holds the editing session. Other tabs are read-only; close the editing tab and reload another to take over. Browsers without Web Locks are read-only.</p>
      <p>Overview shows all six dashboard panels. On tablets and phones, expand a panel to view its controls and sample data.</p>
      <h3>Reset demo data</h3>
      <p>Replace only this prototype’s local records and recorded activity with starter data. Other browser data is untouched. This discards your local changes.</p>
      <button ref={resetTrigger} className="action-link" disabled={!canEdit} onClick={() => {
        setConfirmReset(true)
        setResult('')
      }}>Reset to starter records</button>
      {confirmReset && <div className="reset-confirmation">
        <p>Discard all local incidents, edits, handoffs and activity in this demo?</p>
        <div className="form-actions">
          <button className="action-link" onClick={confirmDemoReset}>Confirm reset</button>
          <button className="action-link" onClick={closeConfirmation}>Cancel reset</button>
        </div>
      </div>}
      <p role="status">{result}</p>
      <Link className="inline-link" to="/">Back to Overview</Link>
    </section>
  </>
}

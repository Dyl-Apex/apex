import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast-manager'
import { validateIncident, type IncidentInput, type Operation } from '@/operations/model'
import { IncidentFields } from './incident-fields'
import { readIncidentInput } from './incident-form-data'
import type { IncidentOrigin } from './incident-creation'
import { IncidentFormDialog } from './incident-form-dialog'

type NewIncidentPageProps = {
  update: (action: Operation) => boolean
  desktop: boolean
  origin: IncidentOrigin
  warning: string
}

export function NewIncidentPage({ update, desktop, origin, warning }: NewIncidentPageProps) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [open, setOpen] = useState(true)
  const [draft, setDraft] = useState<IncidentInput>({ unit: '', location: '', priority: 'Standard', notes: '' })
  const submitted = useRef(false)
  const closing = useRef(false)
  function returnToOrigin() {
    navigate(origin.path, { replace: true })
  }
  function close() {
    if (!desktop) { returnToOrigin(); return }
    closing.current = true
    setOpen(false)
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitted.current) return
    const input = readIncidentInput(event.currentTarget)
    const message = validateIncident(input)
    if (message) { setError(message); return }
    setError('')
    const id = `OTR-${crypto.randomUUID().toUpperCase()}`
    if (!update({ type: 'create', incident: { ...input, id, status: 'Open', createdAt: new Date().toISOString() } })) {
      toast.add({ title: 'Incident could not be created.', description: warning || 'Your entries are still here. Try again.', type: 'error', priority: 'high', timeout: 0 })
      return
    }
    submitted.current = true
    toast.add({ title: 'Incident created.', description: `${input.unit} is ready for status updates or a Shop transfer.`, type: 'success' })
    navigate(`/otr/${id}`)
  }
  const form = <form className={`incident-form ${desktop ? 'incident-form-dialog-body' : 'panel'}`} onSubmit={submit}>
    <IncidentFields incident={draft} onChange={setDraft} />
    {error && <p role="alert" className="error">{error}</p>}
    <div className="form-actions"><Button type="submit">Create incident</Button><Button type="button" variant="ghost" className="inline-link incident-form-cancel" onClick={close}>Cancel</Button></div>
  </form>
  if (!desktop) return <>
    <Link className="inline-link back" to={origin.path}>{origin.path.startsWith('/activity') ? 'Back to Activity' : origin.path === '/' ? 'Back to Overview' : 'Back to incident queue'}</Link>
    <div className="page-heading"><div><h1>New roadside incident</h1><p>Add a fictional record to the Apex OTR queue.</p></div></div>
    {form}
  </>
  return <IncidentFormDialog open={open} onClose={close} title="New roadside incident" description="Add a fictional record to the Apex OTR queue." closeLabel="Close new incident"
      onCloseAutoFocus={event => {
        event.preventDefault()
        // Radix fires after the exit animation; resize keeps the draft in this component.
        if (closing.current) returnToOrigin()
        requestAnimationFrame(() => {
          const opener = origin.openerId ? document.getElementById(origin.openerId) : null
          const visibleOpener = opener?.getClientRects().length ? opener : Array.from(document.querySelectorAll<HTMLElement>('[data-incident-create]')).find(element => element.getClientRects().length)
          const target = visibleOpener ?? document.getElementById('unit') ?? document.getElementById('main')
          target?.focus({ preventScroll: true })
        })
      }}>
      {form}
  </IncidentFormDialog>
}

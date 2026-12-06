import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast-manager'
import { validateIncident, type Incident, type IncidentInput, type Operation } from '@/operations/model'
import { IncidentFields } from './incident-fields'
import { IncidentFormDialog } from './incident-form-dialog'
import { readIncidentInput } from './incident-form-data'

type IncidentEditorProps = {
  incident: Incident
  desktop: boolean
  warning: string
  update: (action: Operation) => boolean
  onClose: () => void
  onSaved: (notice: string) => void
}

export function IncidentEditor({ incident, desktop, warning, update, onClose, onSaved }: IncidentEditorProps) {
  const [draft, setDraft] = useState<IncidentInput>(() => ({ unit: incident.unit, location: incident.location, priority: incident.priority, notes: incident.notes }))
  const [error, setError] = useState('')
  const [open, setOpen] = useState(true)
  const saved = useRef(false)
  const inlineTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (!desktop) inlineTitle.current?.focus() }, [desktop])

  function close() {
    if (desktop) setOpen(false)
    else onClose()
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saved.current) return
    const input = readIncidentInput(event.currentTarget)
    const message = validateIncident(input)
    if (message) { setError(message); return }
    setError('')
    if (input.unit === incident.unit && input.location === incident.location && input.priority === incident.priority && input.notes === incident.notes) {
      saved.current = true
      onSaved('No changes to save.')
      close()
      return
    }
    if (!update({ type: 'edit', id: incident.id, input, createdAt: new Date().toISOString() })) {
      toast.add({ title: 'Changes could not be applied.', description: warning || 'Your entries are still here. Try again.', type: 'error', priority: 'high', timeout: 0 })
      return
    }
    saved.current = true
    onSaved('Incident details updated. Its reference and Shop links are preserved.')
    close()
  }
  const form = <form className={`record-edit-form${desktop ? ' incident-form-dialog-body' : ''}`} onSubmit={save}>
    {!desktop && <h2 id="details-title" ref={inlineTitle} tabIndex={-1}>Edit incident</h2>}
    <IncidentFields incident={draft} onChange={setDraft} />
    {error && <p role="alert" className="error">{error}</p>}
    <div className="form-actions"><Button type="submit">Save changes</Button><Button type="button" variant="outline" onClick={close}>Cancel edit</Button></div>
  </form>
  if (!desktop) return form
  return <IncidentFormDialog open={open} onClose={close} title="Edit incident" description={`Update the fictional roadside record for ${incident.unit}.`} closeLabel="Close edit incident" initialFocus="title"
    onCloseAutoFocus={event => {
      event.preventDefault()
      if (!open) onClose()
      else requestAnimationFrame(() => inlineTitle.current?.focus())
    }}>{form}</IncidentFormDialog>
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronLeft, ArrowUpRight } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { RecordMetadata } from '@/components/record-details'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { statuses, validateIncident } from '@/operations/model'
import type { Incident, Operation, Operations } from '@/operations/model'
import { IncidentFields } from './incident-fields'
import { readIncidentInput } from './incident-form-data'

type Update = (action: Operation) => boolean

export function IncidentDetailsPage({ state, update }: { state: Operations; update: Update }) {
  const { id } = useParams()
  const incident = state.incidents.find(item => item.id === id)
  if (!incident) return <><h1>Incident unavailable</h1><p>The incident may have been removed or the link is incorrect.</p><Link className="inline-link" to="/otr">Back to incident queue</Link></>
  return <IncidentRecord key={incident.id} incident={incident} state={state} update={update} />
}

function IncidentRecord({ incident, state, update }: { incident: Incident; state: Operations; update: Update }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [notice, setNotice] = useState(() => typeof location.state?.notice === 'string' ? location.state.notice : '')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const editOpener = useRef<HTMLButtonElement>(null)
  const editTitle = useRef<HTMLHeadingElement>(null)
  const workOrder = state.workOrders.find(item => item.incidentId === incident.id)
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])
  useEffect(() => { if (editing) editTitle.current?.focus() }, [editing])

  function closeEditor() {
    setEditing(false)
    setError('')
    requestAnimationFrame(() => editOpener.current?.focus())
  }

  function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = readIncidentInput(event.currentTarget)
    const message = validateIncident(input)
    if (message) { setError(message); return }
    if (input.unit === incident.unit && input.location === incident.location && input.priority === incident.priority && input.notes === incident.notes) {
      closeEditor()
      setNotice('No changes to save.')
      return
    }
    if (!update({ type: 'edit', id: incident.id, input, createdAt: new Date().toISOString() })) {
      setError('Changes could not be applied. Your entries are still here; check the workspace warning before retrying.')
      return
    }
    closeEditor()
    setNotice('Incident details updated. Its reference and Shop links are preserved.')
  }

  return <div className="record-page">
    <Link className="inline-link back" to="/otr"><ChevronLeft aria-hidden="true" />Back to incident queue</Link>
    <div className="record-heading">
      <div><h1>Incident for {incident.unit}</h1><p>{incident.location}</p></div>
      <div className="badges"><StatusBadge status={incident.priority} /><StatusBadge status={incident.status} /></div>
    </div>
    <p className={notice ? 'record-feedback success' : 'sr-only'} role="status">{notice}</p>
    {!editing && error && <p role="alert" className="error">{error}</p>}
    <div className="panel record-layout">
      <section className={`record-panel record-main${editing ? ' is-editing' : ''}`} aria-labelledby="details-title">
        {editing ? <form className="record-edit-form" onSubmit={edit}>
          <h2 id="details-title" ref={editTitle} tabIndex={-1}>Edit incident</h2>
          <IncidentFields incident={incident} />
          {error && <p role="alert" className="error">{error}</p>}
          <div className="form-actions"><Button type="submit">Save changes</Button><Button type="button" variant="outline" onClick={closeEditor}>Cancel edit</Button></div>
        </form> : <>
          <div className="record-panel-heading"><h2 id="details-title">Incident details</h2><Button ref={editOpener} variant="outline" onClick={() => { setNotice(''); setError(''); setEditing(true) }}>Edit incident</Button></div>
          <div className="record-panel-body">
            <RecordMetadata reference={incident.id} createdAt={incident.createdAt} referenceLabel="Full incident reference for sharing" />
            <section className="record-note" aria-labelledby="incident-notes-title"><h3 id="incident-notes-title">Incident notes</h3><p className="detail-notes">{incident.notes || 'No notes added.'}</p></section>
          </div>
        </>}
      </section>
      {!editing && <div className="record-sidebar">
        <section className="record-panel" aria-labelledby="incident-status-title">
          <div className="record-panel-body">
            <div className="record-controls"><Label id="incident-status-title" htmlFor="status">Status</Label><Select value={incident.status} onValueChange={value => {
              const status = statuses.find(option => option === value)
              if (!status || status === incident.status) return
              setError('')
              if (update({ type: 'status', id: incident.id, status, createdAt: new Date().toISOString() })) setNotice(`Incident status updated to ${status}.`)
              else { setNotice(''); setError('Status could not be changed. Check the workspace warning before retrying.') }
            }}><SelectTrigger className="w-full" id="status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{statuses.map(item => <SelectItem key={item} value={item}><StatusBadge status={item} /></SelectItem>)}</SelectGroup></SelectContent></Select></div>
            <p className="summary-context">Changes apply to this roadside incident only.</p>
          </div>
        </section>
        <section className="record-panel" aria-labelledby="handoff-title">
          <div className="record-panel-heading"><h2 id="handoff-title">Shop handoff</h2>{workOrder && <StatusBadge status={workOrder.status} />}</div>
          <div className="record-panel-body">
            {workOrder ? <>
              <p>Linked Shop work order</p><code className="record-linked-reference">{workOrder.id}</code>
              <Link className="inline-link" to={`/shop/${workOrder.id}`}>View work order <ArrowUpRight size={14} aria-hidden="true" /></Link>
            </> : <>
              <p>Create a linked work order for this unit's Shop follow-up.</p>
              <Button onClick={() => {
                setError('')
                if (update({ type: 'transfer', id: incident.id, workOrderId: `WO-${crypto.randomUUID().toUpperCase()}`, createdAt: new Date().toISOString() })) setNotice('Transferred to Apex Shop. The linked work order is ready to open.')
                else { setNotice(''); setError('Transfer could not be applied. Check the workspace warning or existing Shop link before retrying.') }
              }}>Transfer to Apex Shop</Button>
            </>}
          </div>
        </section>
      </div>}
      {!editing && <footer className="record-footer">
        <p className="summary-context">Local simulation. Data stays in this browser.</p>
        <details className="record-help"><summary>Workflow details</summary><p>Roadside status tracks this incident. Linked Shop work orders have their own repair status. Any incident can transfer once, including resolved incidents. Transferring keeps the current incident status; resolved incidents may be reopened.</p></details>
      </footer>}
    </div>
  </div>
}

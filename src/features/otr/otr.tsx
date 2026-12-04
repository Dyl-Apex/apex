import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { sampleSummary } from '@/data/demo'
import { statuses, validateIncident } from '@/operations/model'
import type { Incident, IncidentInput, Operation, Operations } from '@/operations/model'
import { incidentLabel, incidentTime, selectIncidents } from './queue'

type Update = (action: Operation) => boolean
const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().toUpperCase()}`

export function OtrQueue({ state }: { state: Operations }) {
  const [query, setQuery] = useSearchParams()
  const current = query.get('filter')
  const search = query.get('search') ?? ''
  const sort = query.get('sort') ?? 'newest'
  const incidents = selectIncidents(state.incidents, current, search, sort)
  function setControl(name: string, value: string) {
    setQuery(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }
  function filterPath(filter: string) {
    const next = new URLSearchParams(query)
    if (filter) next.set('filter', filter)
    else next.delete('filter')
    return `/otr${next.size ? `?${next}` : ''}`
  }
  return <>
    <div className="page-heading"><div><h1>Apex OTR</h1><p>Log roadside breakdowns, track dispatch and hand off repairs to the shop.</p></div><Link className="action-link" to="/otr/new">New incident</Link></div>
    <p className="summary-context">This queue contains browser-local incidents, including editable starter records. Open Calls adds {sampleSummary.openCalls} fixed sample calls to active local incidents. Attention Items adds {sampleSummary.overdue} sample exceptions to urgent active local incidents; the Urgent filter shows those local incidents only. No overdue ETA is calculated.</p>
    <section className="panel" aria-labelledby="queue-title">
      <div className="panel-header"><h2 id="queue-title">Incident queue</h2><nav aria-label="Queue filters" className="filters">
        <Link aria-current={!['active', 'urgent'].includes(current ?? '') ? 'page' : undefined} to={filterPath('')}>All</Link>
        <Link aria-current={current === 'active' ? 'page' : undefined} to={filterPath('active')}>Active</Link>
        <Link aria-current={current === 'urgent' ? 'page' : undefined} to={filterPath('urgent')}>Urgent</Link>
      </nav></div>
      <div className="queue-controls">
        <div><Label htmlFor="incident-search">Search unit or location</Label><Input id="incident-search" type="search" value={search} onChange={event => setControl('search', event.target.value)} placeholder="Unit or location" /></div>
        <div><Label htmlFor="incident-sort">Sort incidents</Label><Select value={['newest', 'oldest', 'priority'].includes(sort) ? sort : 'newest'} onValueChange={value => setControl('sort', value)}><SelectTrigger id="incident-sort"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="priority">Urgent first</SelectItem></SelectGroup></SelectContent></Select></div>
      </div>
      <p className="queue-count" role="status">{incidents.length} matching {incidents.length === 1 ? 'incident' : 'incidents'}</p>
      {incidents.length ? <>
        <div className="desktop-queue"><Table><TableHeader><TableRow><TableHead>Unit / reference</TableHead><TableHead>Location</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{incidents.map(incident => <TableRow key={incident.id}>
          <TableCell><Link className="inline-link" to={`/otr/${incident.id}`}>{incident.unit}</Link><p className="incident-meta">{incidentLabel(incident.id)}<br /><time dateTime={incident.createdAt}>{incidentTime(incident.createdAt)}</time></p></TableCell>
          <TableCell>{incident.location}</TableCell><TableCell><Badge variant="secondary">{incident.priority}</Badge></TableCell><TableCell><Badge variant="secondary">{incident.status}</Badge></TableCell>
        </TableRow>)}</TableBody></Table></div>
        <ul className="records mobile-queue">{incidents.map(incident => <li key={incident.id}><Link to={`/otr/${incident.id}`}><strong>{incident.unit}</strong><span>{incident.location}</span><span className="incident-meta">{incidentLabel(incident.id)} · <time dateTime={incident.createdAt}>{incidentTime(incident.createdAt)}</time></span></Link><div className="badges"><Badge variant="secondary">{incident.priority}</Badge><Badge variant="secondary">{incident.status}</Badge></div></li>)}</ul>
      </> : <div className="empty"><p>No incidents match your search and filter.</p><Link className="inline-link" to="/otr">Clear search and filters</Link> · <Link className="inline-link" to="/otr/new">Create an incident</Link></div>}
    </section>
  </>
}

function IncidentFields({ incident }: { incident?: IncidentInput }) {
  return <>
    <div><Label htmlFor="unit">Unit ID</Label><Input id="unit" name="unit" required maxLength={32} defaultValue={incident?.unit} placeholder="TRL-482" /></div>
    <div><Label htmlFor="location">Location</Label><Input id="location" name="location" required maxLength={120} defaultValue={incident?.location} placeholder="Calgary, AB" /></div>
    <div><Label htmlFor="priority">Priority</Label><Select name="priority" defaultValue={incident?.priority ?? 'Standard'}><SelectTrigger className="w-full" id="priority"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup><SelectItem value="Standard"><Badge variant="secondary">Standard</Badge></SelectItem><SelectItem value="Urgent"><Badge variant="secondary">Urgent</Badge></SelectItem></SelectGroup></SelectContent></Select></div>
    <div><Label htmlFor="notes">Notes</Label><textarea id="notes" name="notes" rows={4} maxLength={600} defaultValue={incident?.notes} /></div>
  </>
}
function readInput(form: HTMLFormElement): IncidentInput {
  const fields = new FormData(form)
  return { unit: String(fields.get('unit') ?? '').trim(), location: String(fields.get('location') ?? '').trim(), notes: String(fields.get('notes') ?? '').trim(), priority: fields.get('priority') === 'Urgent' ? 'Urgent' : 'Standard' }
}

export function NewIncident({ update }: { update: Update }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const submitted = useRef(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitted.current) return
    const input = readInput(event.currentTarget)
    const message = validateIncident(input)
    if (message) { setError(message); return }
    const id = newId('OTR')
    if (!update({ type: 'create', incident: { ...input, id, status: 'Open', createdAt: new Date().toISOString() } })) {
      setError('Incident could not be created. Your entries are still here; check the workspace warning and try again.')
      return
    }
    submitted.current = true
    navigate(`/otr/${id}`, { state: { notice: 'Incident created. You can update its status or transfer it to Shop.' } })
  }
  return <>
    <Link className="inline-link back" to="/otr">Back to incident queue</Link>
    <div className="page-heading"><div><h1>New roadside incident</h1><p>Add a fictional record to the Apex OTR queue.</p></div></div>
    <form className="panel incident-form" onSubmit={submit}>
      <IncidentFields />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="form-actions"><Button type="submit">Create incident</Button><Link className="inline-link" to="/otr">Cancel</Link></div>
    </form>
  </>
}

export function IncidentDetails({ state, update }: { state: Operations; update: Update }) {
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
    const input = readInput(event.currentTarget)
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
  return <>
    <Link className="inline-link back" to="/otr">Back to incident queue</Link>
    <div className="page-heading"><div><h1>Incident for {incident.unit}</h1><p>{incident.location}</p><p className="incident-meta">{incidentLabel(incident.id)} · Created <time dateTime={incident.createdAt}>{incidentTime(incident.createdAt)}</time></p></div><div className="badges"><Badge variant="secondary">{incident.priority}</Badge><Badge variant="secondary">{incident.status}</Badge></div></div>
    <p className="success" role="status">{notice}</p>
    {!editing && error && <p role="alert" className="error">{error}</p>}
    <section className="panel incident-form" aria-labelledby="details-title">
      <h2 id="details-title">Incident details</h2>
      <details className="incident-reference"><summary>Full incident reference for sharing</summary><p>{incident.id}</p><p>Use this full reference to identify the incident unambiguously.</p></details>
      {editing ? <form className="incident-form" onSubmit={edit}>
        <h3 ref={editTitle} tabIndex={-1}>Edit incident</h3>
        <IncidentFields incident={incident} />
        {error && <p role="alert" className="error">{error}</p>}
        <div className="form-actions"><Button type="submit">Save changes</Button><Button type="button" variant="outline" onClick={closeEditor}>Cancel edit</Button></div>
      </form> : <>
        <p className="detail-notes">{incident.notes || 'No notes added.'}</p>
        <Button ref={editOpener} variant="outline" onClick={() => { setNotice(''); setError(''); setEditing(true) }}>Edit incident</Button>
        <div><Label htmlFor="status">Status</Label><Select value={incident.status} onValueChange={value => {
          const status = statuses.find(option => option === value)
          if (!status || status === incident.status) return
          setError('')
          if (update({ type: 'status', id: incident.id, status, createdAt: new Date().toISOString() })) setNotice(`Incident status updated to ${status}.`)
          else { setNotice(''); setError('Status could not be changed. Check the workspace warning before retrying.') }
        }}><SelectTrigger className="w-full" id="status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{statuses.map(item => <SelectItem key={item} value={item}><Badge variant="secondary">{item}</Badge></SelectItem>)}</SelectGroup></SelectContent></Select></div>
        <div className="handoff"><h3>Shop handoff</h3><p>Any incident can transfer once, including resolved incidents. Transferring keeps the current incident status; resolved incidents may be reopened.</p>
          {workOrder ? <p>Linked Shop work order. <Link className="inline-link" to={`/shop/${workOrder.id}`}>View work order</Link></p> : <Button onClick={() => {
            setError('')
            if (update({ type: 'transfer', id: incident.id, workOrderId: newId('WO'), createdAt: new Date().toISOString() })) setNotice('Transferred to Apex Shop. The linked work order is ready to open.')
            else { setNotice(''); setError('Transfer could not be applied. Check the workspace warning or existing Shop link before retrying.') }
          }}>Transfer to Apex Shop</Button>}
        </div>
      </>}
    </section>
  </>
}

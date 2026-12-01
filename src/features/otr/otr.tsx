import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { statuses, validateIncident } from '@/operations/model'
import type { IncidentInput, Operation, Operations } from '@/operations/model'

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().toUpperCase()}`

export function OtrQueue({ state }: { state: Operations }) {
  const [query] = useSearchParams()
  const current = query.get('filter')
  const incidents = state.incidents.filter((item) => {
    if (current === 'active') return item.status !== 'Resolved'
    if (current === 'urgent') return item.status !== 'Resolved' && item.priority === 'Urgent'
    return true
  })

  return (
    <>
      <div className="page-heading"><div><h1>Apex OTR</h1><p>Log roadside breakdowns, track dispatch and hand off repairs to the shop.</p></div><Link className="action-link" to="/otr/new">New incident</Link></div>
      <section className="panel" aria-labelledby="queue-title">
        <div className="panel-header"><h2 id="queue-title">Incident queue</h2>
          <nav aria-label="Queue filters" className="filters">
            <Link aria-current={!['active', 'urgent'].includes(current ?? '') ? 'page' : undefined} to="/otr">All</Link>
            <Link aria-current={current === 'active' ? 'page' : undefined} to="/otr?filter=active">Active</Link>
            <Link aria-current={current === 'urgent' ? 'page' : undefined} to="/otr?filter=urgent">Urgent</Link>
          </nav>
        </div>
        {incidents.length ? <>
          <div className="desktop-queue"><Table>
            <TableHeader><TableRow><TableHead>Unit</TableHead><TableHead>Location</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{incidents.map((incident) => (
              <TableRow key={incident.id}>
                <TableCell><Link className="inline-link" to={`/otr/${incident.id}`}>{incident.unit}</Link></TableCell>
                <TableCell>{incident.location}</TableCell>
                <TableCell><Badge variant={incident.priority === 'Urgent' ? 'destructive' : 'secondary'}>{incident.priority}</Badge></TableCell>
                <TableCell><Badge variant="outline">{incident.status}</Badge></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
          <ul className="records mobile-queue">{incidents.map((incident) => (
            <li key={incident.id}><Link to={`/otr/${incident.id}`}><strong>{incident.unit}</strong> <span>{incident.location}</span></Link><div className="badges"><Badge variant={incident.priority === 'Urgent' ? 'destructive' : 'secondary'}>{incident.priority}</Badge><Badge variant="outline">{incident.status}</Badge></div></li>
          ))}</ul>
        </> : <p className="empty">No incidents match this filter.</p>}
      </section>
    </>
  )
}

export function NewIncident({ update }: { update: (action: Operation) => void }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const input: IncidentInput = {
      unit: String(fields.get('unit') ?? '').trim(),
      location: String(fields.get('location') ?? '').trim(),
      notes: String(fields.get('notes') ?? '').trim(),
      priority: fields.get('priority') === 'Urgent' ? 'Urgent' : 'Standard',
    }
    const message = validateIncident(input)
    if (message) {
      setError(message)
      return
    }
    const id = newId('OTR')
    update({ type: 'create', incident: { ...input, id, status: 'Open', createdAt: new Date().toISOString() } })
    navigate(`/otr/${id}`)
  }

  return (
    <>
      <Link className="inline-link back" to="/otr">Back to incident queue</Link>
      <div className="page-heading"><div><h1>New roadside incident</h1><p>Add a fictional record to the Apex OTR queue.</p></div></div>
      <form className="panel incident-form" onSubmit={submit}>
        <div><Label htmlFor="unit">Unit ID</Label><Input id="unit" name="unit" required maxLength={32} placeholder="TRL-482" /></div>
        <div><Label htmlFor="location">Location</Label><Input id="location" name="location" required maxLength={120} placeholder="Calgary, AB" /></div>
        <div><Label htmlFor="priority">Priority</Label><Select name="priority" defaultValue="Standard"><SelectTrigger className="w-full" id="priority"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup><SelectItem value="Standard">Standard</SelectItem><SelectItem value="Urgent">Urgent</SelectItem></SelectGroup></SelectContent></Select></div>
        <div><Label htmlFor="notes">Notes</Label><textarea id="notes" name="notes" rows={4} maxLength={600} /></div>
        {error && <p role="alert" className="error">{error}</p>}
        <Button type="submit">Create incident</Button>
      </form>
    </>
  )
}

export function IncidentDetails({ state, update }: { state: Operations; update: (action: Operation) => void }) {
  const { id } = useParams()
  const incident = state.incidents.find((item) => item.id === id)
  if (!incident) return <><h1>Incident unavailable</h1><Link className="inline-link" to="/otr">Back to incident queue</Link></>
  const workOrder = state.workOrders.find((item) => item.incidentId === incident.id)

  return (
    <>
      <Link className="inline-link back" to="/otr">Back to incident queue</Link>
      <div className="page-heading"><div><h1>Incident for {incident.unit}</h1><p>{incident.location}</p></div><Badge variant={incident.priority === 'Urgent' ? 'destructive' : 'secondary'}>{incident.priority}</Badge></div>
      <section className="panel incident-form" aria-labelledby="details-title">
        <h2 id="details-title">Incident details</h2>
        <p className="detail-notes">{incident.notes || 'No notes added.'}</p>
        <div><Label htmlFor="status">Status</Label>
          <Select value={incident.status} onValueChange={(value) => {
            const status = statuses.find((option) => option === value)
            if (status) update({ type: 'status', id: incident.id, status })
          }}><SelectTrigger className="w-full" id="status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{statuses.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent></Select>
        </div>
        <div className="handoff">
          <h3>Shop handoff</h3>
          {workOrder ? <p role="status">Work order created. <Link className="inline-link" to={`/shop#${workOrder.id}`}>View work order</Link></p> : <Button onClick={() => update({ type: 'transfer', id: incident.id, workOrderId: newId('WO'), createdAt: new Date().toISOString() })}>Transfer to Apex Shop</Button>}
        </div>
      </section>
    </>
  )
}

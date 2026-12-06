import { useRef, useState } from 'react'
import { ChevronLeft, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { RecordMetadata } from '@/components/record-details'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast-manager'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { statuses } from '@/operations/model'
import type { Incident, Operation, Operations } from '@/operations/model'
import { IncidentEditor } from './incident-editor'
import { useDesktopIncidentForm } from './use-desktop-incident-form'

type Update = (action: Operation) => boolean

export function IncidentDetailsPage({ state, update, warning = '' }: { state: Operations; update: Update; warning?: string }) {
  const { id } = useParams()
  const incident = state.incidents.find(item => item.id === id)
  if (!incident) return <><h1>Incident unavailable</h1><p>The incident may have been removed or the link is incorrect.</p><Link className="inline-link" to="/otr">Back to incident queue</Link></>
  return <IncidentRecord key={incident.id} incident={incident} state={state} update={update} warning={warning} />
}

function IncidentRecord({ incident, state, update, warning }: { incident: Incident; state: Operations; update: Update; warning: string }) {
  const [editing, setEditing] = useState(false)
  const desktop = useDesktopIncidentForm()
  const inlineEditing = editing && !desktop
  const editOpener = useRef<HTMLButtonElement>(null)
  const workOrder = state.workOrders.find(item => item.incidentId === incident.id)

  function closeEditor() {
    setEditing(false)
    requestAnimationFrame(() => editOpener.current?.focus())
  }

  return <div className="record-page">
    <Link className="inline-link back" to="/otr"><ChevronLeft aria-hidden="true" />Back to incident queue</Link>
    <div className="record-heading">
      <div><h1>Incident for {incident.unit}</h1><p>{incident.location}</p></div>
      <div className="badges"><StatusBadge status={incident.priority} /><StatusBadge status={incident.status} /></div>
    </div>
    <div className="panel record-layout">
      <section className={`record-panel record-main${inlineEditing ? ' is-editing' : ''}`} aria-labelledby="details-title">
        {!inlineEditing && <>
          <div className="record-panel-heading"><h2 id="details-title">Incident details</h2><Button ref={editOpener} variant="outline" onClick={() => setEditing(true)}>Edit incident</Button></div>
          <div className="record-panel-body">
            <RecordMetadata reference={incident.id} createdAt={incident.createdAt} referenceLabel="Full incident reference for sharing">
              <div className="record-status-field"><dt><Label id="incident-status-title" htmlFor="status">Status</Label></dt><dd><Select value={incident.status} onValueChange={value => {
                const status = statuses.find(option => option === value)
                if (!status || status === incident.status) return
                if (update({ type: 'status', id: incident.id, status, createdAt: new Date().toISOString() })) toast.add({ title: `Incident status updated to ${status}.`, description: incident.unit, type: 'success' })
                else toast.add({ title: 'Status could not be changed.', description: warning || 'Review the current incident before retrying.', type: 'error', priority: 'high', timeout: 0 })
              }}><SelectTrigger className="w-full" id="status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{statuses.map(item => <SelectItem key={item} value={item}><StatusBadge status={item} /></SelectItem>)}</SelectGroup></SelectContent></Select></dd></div>
            </RecordMetadata>
            <section className="record-note" aria-labelledby="incident-notes-title"><h3 id="incident-notes-title">Incident notes</h3><p className="detail-notes">{incident.notes || 'No notes added.'}</p></section>
          </div>
        </>}
        {editing && <IncidentEditor incident={incident} desktop={desktop} warning={warning} update={update} onClose={closeEditor} onSaved={message => toast.add({ title: message, type: message === 'No changes to save.' ? 'info' : 'success' })} />}
      </section>
      {!inlineEditing && <div className="record-sidebar">
        <section className="record-panel" aria-labelledby="handoff-title">
          <div className="record-panel-heading"><h2 id="handoff-title">Shop handoff</h2>{workOrder && <StatusBadge status={workOrder.status} />}</div>
          <div className="record-panel-body">
            {workOrder ? <>
              <p>Linked Shop work order</p><code className="record-linked-reference">{workOrder.id}</code>
              <Link className="inline-link" to={`/shop/${workOrder.id}`}>View work order <ArrowUpRight size={14} aria-hidden="true" /></Link>
            </> : <>
              <p>Create a linked work order for this unit's Shop follow-up.</p>
              <Button onClick={() => {
                if (update({ type: 'transfer', id: incident.id, workOrderId: `WO-${crypto.randomUUID().toUpperCase()}`, createdAt: new Date().toISOString() })) toast.add({ title: 'Transferred to Apex Shop.', description: 'The linked work order is ready to open.', type: 'success' })
                else toast.add({ title: 'Transfer could not be applied.', description: warning || 'Review the existing Shop link before retrying.', type: 'error', priority: 'high', timeout: 0 })
              }}>Transfer to Apex Shop</Button>
            </>}
          </div>
        </section>
      </div>}
    </div>
  </div>
}

import { useState } from 'react'
import { ChevronLeft, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import '@/components/record-details.css'
import './work-order-details.css'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { StatusBadge } from '@/components/status-badge'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { workOrderStatuses } from '@/operations/model'
import type { Incident, Operation, Operations, WorkOrder } from '@/operations/model'

type Update = (action: Operation) => boolean

export function WorkOrderDetailsPage({ state, update }: { state: Operations; update: Update }) {
  const { id } = useParams()
  const order = state.workOrders.find(item => item.id === id)
  const incident = state.incidents.find(item => item.id === order?.incidentId)
  if (!order || !incident) return <><h1>Work order unavailable</h1><p>The order or its source incident could not be found in this browser.</p><Link className="inline-link" to="/shop">Back to work orders</Link></>
  return <WorkOrderEditor key={order.id} order={order} incident={incident} update={update} />
}

function WorkOrderEditor({ order, incident, update }: { order: WorkOrder; incident: Incident; update: Update }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  return <div className="record-page">
    <Link className="inline-link back" to="/shop"><ChevronLeft aria-hidden="true" />Back to work orders</Link>
    <div className="record-heading"><div><h1>Work order for {incident.unit}</h1><p>{incident.location}</p></div><div className="badges"><StatusBadge status={order.status} /></div></div>
    <section className="panel work-order-details" aria-labelledby="work-order-title">
      <header className="work-order-header">
        <h2 id="work-order-title">Shop follow-up</h2>
        <div className="work-order-status">
          <Label className="sr-only" htmlFor="work-order-status">Work-order status</Label>
          <Select value={order.status} onValueChange={value => {
            const status = workOrderStatuses.find(option => option === value)
            setFeedback('')
            setError('')
            if (!status) { setError('Choose a valid work-order status.'); return }
            if (status === order.status) return
            if (update({ type: 'work-order-status', id: order.id, status, createdAt: new Date().toISOString() })) {
              setFeedback(`Work-order status updated to ${status} in this tab.`)
            } else setError('The status could not be changed. Review the workspace warning and current order before trying again.')
          }}><SelectTrigger className="w-full" id="work-order-status" aria-describedby="work-order-status-help"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{workOrderStatuses.map(status => <SelectItem key={status} value={status}><StatusBadge status={status} /></SelectItem>)}</SelectGroup></SelectContent></Select>
          <p id="work-order-status-help" className="summary-context">Changes apply to this work order only.</p>
        </div>
      </header>
      <p className={feedback ? 'record-feedback success' : 'sr-only'} role="status">{feedback}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <dl className="work-order-metadata">
        <div><dt>Work order:</dt><dd><code className="work-order-reference-preview">{order.id.length > 22 ? `${order.id.slice(0, 16)}…` : order.id}</code></dd></div>
        <div><dt>Created:</dt><dd><time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString(undefined, {
          year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
        })}</time></dd></div>
        <div className="work-order-reference"><dt className="sr-only">Record reference</dt><dd><details className="record-full-reference"><summary>Full work-order reference</summary><code>{order.id}</code></details></dd></div>
      </dl>
      <Tabs defaultValue="source">
        <TabsList aria-label="Work-order information" className="work-order-tabs">
          <TabsTrigger value="source">Source incident</TabsTrigger>
          <TabsTrigger value="workflow">Workflow details</TabsTrigger>
        </TabsList>
        <TabsContent value="source" className="work-order-tab-content">
          <section className="record-note work-order-source-notes" aria-labelledby="source-notes-title"><h3 id="source-notes-title">Source notes</h3><p className="detail-notes">{incident.notes || 'No source notes added.'}</p></section>
          <div className="work-order-source">
            <dl className="record-metadata-grid">
              <div><dt>Source incident</dt><dd><code className="record-linked-reference">{incident.id}</code></dd></div>
              <div><dt>Source priority</dt><dd><StatusBadge status={incident.priority} /></dd></div>
              <div><dt>Roadside status</dt><dd><StatusBadge status={incident.status} /></dd></div>
            </dl>
            <Link className="inline-link" to={`/otr/${incident.id}`}>View source incident <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
        </TabsContent>
        <TabsContent value="workflow" className="work-order-tab-content">
          <p>Source details follow the current incident. Shop status is independent of roadside status.</p>
          <p>Any status can be selected for review or correction; reopening a completed order returns it to unfinished job counts.</p>
          <p>Estimates, inventory, invoicing and repair assignment are unavailable.</p>
        </TabsContent>
      </Tabs>
      <p className="summary-context">Local simulation. Data stays in this browser.</p>
    </section>
  </div>
}

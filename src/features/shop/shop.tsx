import { useState } from 'react'
import { Copy as CopyIcon } from 'lucide-react'
import { isUnfinishedWorkOrder } from '@/operations/selectors'
import { Link, useParams } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { sampleSummary } from '@/data/demo'
import { workOrderStatuses } from '@/operations/model'
import type { Incident, Operation, Operations, WorkOrder } from '@/operations/model'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import './shop.css'

const createdDate = new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
const createdTime = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' })

function QueueReference({ id }: { id: string }) {
  const [feedback, setFeedback] = useState('')

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(id)
      setFeedback('Reference copied.')
    } catch {
      setFeedback('Could not copy. Expand Full reference to select and copy the text.')
    }
  }

  return <div className="shop-reference">
    <span className="shop-reference-preview">{id}</span>
    <div className="shop-reference-controls">
      <details><summary>Full reference</summary><p className="record-reference">{id}</p></details>
      <Button variant="ghost" size="sm" className="inline-link shop-copy" aria-label={`Copy work-order reference ${id}`} title="Copy work-order reference" onClick={copyReference}><CopyIcon className="shop-copy-icon" aria-hidden="true" /><span className="shop-copy-text">Copy</span></Button>
    </div>
    <p className="shop-copy-feedback" role="status">{feedback}</p>
  </div>
}

export function Shop({ state }: { state: Operations }) {
  const active = state.workOrders.filter(isUnfinishedWorkOrder).length
  return <>
    <div className="page-heading"><div><h1>Apex Shop</h1><p>Review roadside handoffs and update their local repair workflow.</p></div></div>
    <p className="summary-context">This queue shows {state.workOrders.length} browser-local orders ({active} unfinished). Overview Work Orders adds {sampleSummary.workOrders} fixed samples to all local orders; the application card adds {sampleSummary.shopJobs} sample jobs to unfinished local orders. Samples are not editable here. Estimates, inventory and invoicing are unavailable.</p>
    <section className="panel" aria-labelledby="orders-title">
      <div className="panel-header"><h2 id="orders-title">Work orders</h2></div>
      {state.workOrders.length ? <Table className="shop-orders" role="table" aria-labelledby="orders-title">
        <TableHeader role="rowgroup"><TableRow role="row">
          <TableHead scope="col" role="columnheader">Unit</TableHead>
          <TableHead scope="col" role="columnheader">Work-order reference</TableHead>
          <TableHead scope="col" role="columnheader">Created</TableHead>
          <TableHead scope="col" role="columnheader">Status</TableHead>
          <TableHead scope="col" role="columnheader">Action</TableHead>
        </TableRow></TableHeader>
        <TableBody role="rowgroup">{state.workOrders.map(order => {
          const incident = state.incidents.find(item => item.id === order.incidentId)
          const created = new Date(order.createdAt)
          return <TableRow key={order.id} id={order.id} role="row">
            <TableHead scope="row" role="rowheader" className="shop-unit">{incident?.unit ?? 'Source unavailable'}</TableHead>
            <TableCell role="cell" className="shop-reference-cell"><QueueReference id={order.id} /></TableCell>
            <TableCell role="cell" className="shop-created-cell"><time className="shop-created" dateTime={order.createdAt}>{createdDate.format(created)} / {createdTime.format(created)}</time></TableCell>
            <TableCell role="cell" className="shop-status-cell"><StatusBadge status={order.status} /></TableCell>
            <TableCell role="cell" className="shop-actions-cell"><div className="shop-actions">
              <Link className="inline-link shop-review" to={`/shop/${order.id}`}>Review work order <span aria-hidden="true">→</span></Link>
              <Link className="inline-link" to={`/otr/${order.incidentId}`}>View source incident</Link>
            </div></TableCell>
          </TableRow>
        })}</TableBody></Table> : <p className="empty">No work orders yet. <Link className="inline-link" to="/otr">Open OTR and transfer an incident</Link> to get started.</p>}
    </section>
  </>
}

function Reference({ order }: { order: WorkOrder }) {
  return <><p>Created <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></p><details><summary>Full work-order reference</summary><p className="detail-notes record-reference">{order.id}</p></details></>
}

export function WorkOrderDetails({ state, update }: { state: Operations; update: (action: Operation) => boolean }) {
  const { id } = useParams()
  const order = state.workOrders.find(item => item.id === id)
  const incident = state.incidents.find(item => item.id === order?.incidentId)
  if (!order || !incident) return <><h1>Work order unavailable</h1><p>The order or its source incident could not be found in this browser.</p><Link className="inline-link" to="/shop">Back to work orders</Link></>
  return <WorkOrderEditor key={order.id} order={order} incident={incident} update={update} />
}

function WorkOrderEditor({ order, incident, update }: { order: WorkOrder; incident: Incident; update: (action: Operation) => boolean }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  return <>
    <Link className="inline-link back" to="/shop">Back to work orders</Link>
    <div className="page-heading"><div><h1>Work order for {incident.unit}</h1><p>{incident.location}</p></div><StatusBadge status={order.status} /></div>
    <section className="panel incident-form" aria-labelledby="work-order-title">
      <h2 id="work-order-title">Shop follow-up</h2>
      <Reference order={order} />
      <p>Source priority: <StatusBadge status={incident.priority} /> · Roadside status: <StatusBadge status={incident.status} /></p>
      <p className="detail-notes">{incident.notes || 'No source notes added.'}</p>
      <p className="summary-context">Source details follow the current incident. Shop status is independent of roadside status. Any Shop status can be selected for review or correction; reopening a completed order returns it to unfinished job counts. This local simulation does not invoice or assign repairs.</p>
      <div><Label htmlFor="work-order-status">Work-order status</Label>
        <Select value={order.status} onValueChange={value => {
          const status = workOrderStatuses.find(option => option === value)
          setFeedback('')
          setError('')
          if (!status) { setError('Choose a valid work-order status.'); return }
          if (status === order.status) return
          if (update({ type: 'work-order-status', id: order.id, status, createdAt: new Date().toISOString() })) {
            setFeedback(`Work-order status updated to ${status} in this tab.`)
          } else setError('The status could not be changed. Review the workspace warning and current order before trying again.')
        }}><SelectTrigger className="w-full" id="work-order-status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{workOrderStatuses.map(status => <SelectItem key={status} value={status}><StatusBadge status={status} /></SelectItem>)}</SelectGroup></SelectContent></Select>
      </div>
      <p role="status">{feedback}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <Link className="inline-link" to={`/otr/${incident.id}`}>View source incident</Link>
    </section>
  </>
}

import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { sampleSummary } from '@/data/demo'
import { workOrderStatuses } from '@/operations/model'
import type { Incident, Operation, Operations, WorkOrder } from '@/operations/model'

function Reference({ order }: { order: WorkOrder }) {
  return <><p>Created <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></p><details><summary>Full work-order reference</summary><p className="detail-notes record-reference">{order.id}</p></details></>
}

export function Shop({ state }: { state: Operations }) {
  const active = state.workOrders.filter(order => order.status !== 'Completed').length
  return <>
    <div className="page-heading"><div><h1>Apex Shop</h1><p>Review roadside handoffs and update their local repair workflow.</p></div></div>
    <p className="summary-context">This queue shows {state.workOrders.length} browser-local orders ({active} unfinished). Overview Work Orders adds {sampleSummary.workOrders} fixed samples to all local orders; the application card adds {sampleSummary.shopJobs} sample jobs to unfinished local orders. Samples are not editable here. Estimates, inventory and invoicing are unavailable.</p>
    <section className="panel" aria-labelledby="orders-title">
      <div className="panel-header"><h2 id="orders-title">Work orders</h2></div>
      {state.workOrders.length ? <ul className="records work-orders">{state.workOrders.map(order => {
        const incident = state.incidents.find(item => item.id === order.incidentId)
        return <li key={order.id} id={order.id}>
          <div><Link className="inline-link" to={`/shop/${order.id}`}><strong>{incident?.unit ?? 'Source unavailable'}</strong><span>Review work order</span></Link><Reference order={order} /><Link className="inline-link" to={`/otr/${order.incidentId}`}>View source incident</Link></div>
          <Badge variant="secondary">{order.status}</Badge>
        </li>
      })}</ul> : <p className="empty">No work orders yet. <Link className="inline-link" to="/otr">Open OTR and transfer an incident</Link> to get started.</p>}
    </section>
  </>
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
    <div className="page-heading"><div><h1>Work order for {incident.unit}</h1><p>{incident.location}</p></div><Badge variant="secondary">{order.status}</Badge></div>
    <section className="panel incident-form" aria-labelledby="work-order-title">
      <h2 id="work-order-title">Shop follow-up</h2>
      <Reference order={order} />
      <p>Source priority: <Badge variant="secondary">{incident.priority}</Badge> · Roadside status: <Badge variant="secondary">{incident.status}</Badge></p>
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
        }}><SelectTrigger className="w-full" id="work-order-status"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{workOrderStatuses.map(status => <SelectItem key={status} value={status}><Badge variant="secondary">{status}</Badge></SelectItem>)}</SelectGroup></SelectContent></Select>
      </div>
      <p role="status">{feedback}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <Link className="inline-link" to={`/otr/${incident.id}`}>View source incident</Link>
    </section>
  </>
}
import { useLayoutEffect, useRef, useState } from 'react'
import { Copy as CopyIcon } from 'lucide-react'
import { isUnfinishedWorkOrder } from '@/operations/selectors'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast-manager'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { sampleSummary } from '@/data/demo'
import type { Operations } from '@/operations/model'
import './shop.css'

const createdDate = new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
const createdTime = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' })

function QueueReference({ id }: { id: string }) {
  const preview = useRef<HTMLSpanElement>(null)
  const [truncated, setTruncated] = useState(false)

  useLayoutEffect(() => {
    const element = preview.current
    if (!element) return
    let active = true
    const measure = () => {
      if (active) setTruncated(element.scrollWidth > element.clientWidth + 1)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    void document.fonts.ready.then(measure)
    return () => { active = false; observer.disconnect() }
  }, [id])

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(id)
      toast.add({ id: 'copy-reference', title: 'Reference copied.', description: id, type: 'success', timeout: 5000, priority: 'low' })
    } catch {
      toast.add({ id: 'copy-reference', title: 'Could not copy.', description: truncated ? 'Expand Full reference to select and copy the text.' : 'Select and copy the reference text.', type: 'error', priority: 'high', timeout: 0 })
    }
  }

  return <div className="shop-reference">
    <span ref={preview} className="shop-reference-preview">{id}</span>
    <div className="shop-reference-controls">
      {truncated && <details><summary>Full reference</summary><p className="record-reference">{id}</p></details>}
      <Button variant="ghost" size="sm" className="inline-link shop-copy" aria-label={`Copy work-order reference ${id}`} title="Copy work-order reference" onClick={copyReference}><CopyIcon className="shop-copy-icon" aria-hidden="true" /><span className="shop-copy-text">Copy</span></Button>
    </div>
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

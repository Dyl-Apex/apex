import { Link, useLocation } from 'react-router'
import { Badge } from '@/components/ui/badge'
import type { Operations } from '@/operations/model'

export function Shop({ state }: { state: Operations }) {
  const { hash } = useLocation()
  return (
    <>
      <div className="page-heading"><div><h1>Apex Shop</h1><p>Follow up on roadside incidents transferred into shop work orders.</p></div></div>
      <section className="panel" aria-labelledby="orders-title">
        <div className="panel-header"><h2 id="orders-title">Work orders</h2></div>
        {state.workOrders.length ? <ul className="records work-orders">{state.workOrders.map((order) => {
          const incident = state.incidents.find(({ id }) => id === order.incidentId)
          return <li key={order.id} id={order.id} className={hash === `#${order.id}` ? 'selected-order' : undefined}>
            <div><strong>{incident?.unit ?? 'Unassigned unit'}</strong><span className="order-id">{order.id}</span><Link className="inline-link" to={`/otr/${order.incidentId}`}>View source incident</Link></div>
            <Badge variant="secondary">Shop follow-up</Badge>
          </li>
        })}</ul> : <p className="empty">No work orders yet. Transfer an incident from Apex OTR to get started.</p>}
      </section>
    </>
  )
}

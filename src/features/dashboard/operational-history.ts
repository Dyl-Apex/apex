import type { OperationEvent, Operations } from '@/operations/model'

export function recentEvents(events: OperationEvent[], limit = events.length) {
  if (limit <= 0) return []
  return events.slice(-limit).reverse()
}

export function eventPath(event: OperationEvent, state: Operations) {
  if (event.type === 'work-order-status') return state.workOrders.some(order => order.id === event.recordId) ? `/shop/${event.recordId}` : null
  if (event.type === 'shop-transfer') {
    const order = state.workOrders.find(item => item.incidentId === event.recordId)
    return order ? `/shop/${order.id}` : null
  }
  return state.incidents.some(incident => incident.id === event.recordId) ? `/otr/${event.recordId}` : null
}

export function utcDailyEvents(events: OperationEvent[], now: Date) {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const days = Array.from({ length: 7 }, (_, index) => ({ day: new Date(end - (6 - index) * 86400000).toISOString().slice(0, 10), count: 0 }))
  for (const event of events) {
    const timestamp = Date.parse(event.createdAt)
    if (!Number.isFinite(timestamp)) continue
    const day = new Date(timestamp).toISOString().slice(0, 10)
    const bucket = days.find(item => item.day === day)
    if (bucket) bucket.count += 1
  }
  return days
}

export function operationalPriorities(state: Operations) {
  const incidents = state.incidents.filter(incident => incident.status !== 'Resolved').flatMap(incident => {
    const transferred = state.workOrders.some(order => order.incidentId === incident.id)
    if (incident.priority !== 'Urgent' && transferred) return []
    return [{ key: incident.id, title: incident.unit, detail: `OTR · ${transferred ? 'Shop handoff linked' : 'Awaiting Shop handoff'}`, tone: incident.priority === 'Urgent' ? 'high' : 'low', badge: incident.priority === 'Urgent' ? 'Urgent' : incident.status, path: `/otr/${incident.id}`, type: 'OTR' }]
  })
  const orders = state.workOrders.filter(order => order.status !== 'Completed').map(order => ({
    key: order.id, title: state.incidents.find(incident => incident.id === order.incidentId)?.unit ?? 'Source incident', detail: 'Shop · Work order', tone: 'medium', badge: order.status, path: `/shop/${order.id}`, type: 'Shop',
  }))
  return [...incidents, ...orders]
}

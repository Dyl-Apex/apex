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

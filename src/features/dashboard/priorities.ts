import { isActiveIncident, isUnfinishedWorkOrder } from '@/operations/selectors'
import type { Operations } from '@/operations/model'

type OperationalPriority = {
  key: string
  title: string
  detail: string
  tone: 'high' | 'medium' | 'low'
  badge: string
  path: string
  type: 'OTR' | 'Shop'
}

export function operationalPriorities(state: Operations): OperationalPriority[] {
  const incidents: OperationalPriority[] = state.incidents.filter(isActiveIncident).flatMap(incident => {
    const transferred = state.workOrders.some(order => order.incidentId === incident.id)
    if (incident.priority !== 'Urgent' && transferred) return []
    return [{ key: incident.id, title: incident.unit, detail: `OTR · ${transferred ? 'Shop handoff linked' : 'Awaiting Shop handoff'}`, tone: incident.priority === 'Urgent' ? 'high' : 'low', badge: incident.priority === 'Urgent' ? 'Urgent' : incident.status, path: `/otr/${incident.id}`, type: 'OTR' }]
  })
  const orders: OperationalPriority[] = state.workOrders.filter(isUnfinishedWorkOrder).map(order => ({
    key: order.id, title: state.incidents.find(incident => incident.id === order.incidentId)?.unit ?? 'Source incident', detail: 'Shop · Work order', tone: 'medium', badge: order.status, path: `/shop/${order.id}`, type: 'Shop',
  }))
  return [...incidents, ...orders]
}

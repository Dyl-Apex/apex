import { isActiveIncident, isUnfinishedWorkOrder } from '@/operations/selectors'
import type { Operations } from '@/operations/model'

// This fixed template selects current records; it does not infer ETAs or repairs.
export function createHandover(state: Operations) {
  const chronological = <T extends { id: string; createdAt: string }>(a: T, b: T) =>
    Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id)
  const active = state.incidents.filter(isActiveIncident)
  return {
    activeCount: active.length,
    urgent: active.filter(incident => incident.priority === 'Urgent').sort(chronological),
    orders: state.workOrders.filter(isUnfinishedWorkOrder).sort(chronological),
    completedCount: state.workOrders.filter(order => order.status === 'Completed').length,
  }
}

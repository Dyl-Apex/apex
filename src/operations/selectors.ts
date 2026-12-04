import type { Incident, Operations, WorkOrder } from './model'

export const isActiveIncident = (incident: Incident): boolean => incident.status !== 'Resolved'
export const isUnfinishedWorkOrder = (order: WorkOrder): boolean => order.status !== 'Completed'

// Local records only. Each presentation adds its explicitly labelled sample baseline.
export function selectOperationsSummary(state: Operations) {
  const activeIncidents = state.incidents.filter(isActiveIncident)
  return {
    activeIncidents,
    urgentIncidents: activeIncidents.filter(incident => incident.priority === 'Urgent'),
    unfinishedWorkOrders: state.workOrders.filter(isUnfinishedWorkOrder),
  }
}

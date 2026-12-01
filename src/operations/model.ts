export const statuses = ['Open', 'Dispatched', 'Resolved'] as const
export const priorities = ['Standard', 'Urgent'] as const

export type Status = (typeof statuses)[number]
export type Priority = (typeof priorities)[number]
export type IncidentInput = { unit: string; location: string; notes: string; priority: Priority }
export type Incident = IncidentInput & { id: string; status: Status; createdAt: string }
export type WorkOrder = { id: string; incidentId: string; createdAt: string }
export type Operations = { incidents: Incident[]; workOrders: WorkOrder[] }

export type Operation =
  | { type: 'create'; incident: Incident }
  | { type: 'status'; id: string; status: Status }
  | { type: 'transfer'; id: string; workOrderId: string; createdAt: string }

export function validateIncident(input: IncidentInput) {
  if (!input.unit.trim() || input.unit.trim().length > 32) return 'Enter a unit ID of 1–32 characters.'
  if (!input.location.trim() || input.location.trim().length > 120) return 'Enter a location of 1–120 characters.'
  if (input.notes.length > 600) return 'Keep notes to 600 characters or fewer.'
  if (!priorities.includes(input.priority)) return 'Choose a valid priority.'
  return null
}

export function operationsReducer(state: Operations, action: Operation): Operations {
  switch (action.type) {
    case 'create':
      if (validateIncident(action.incident) || state.incidents.some(({ id }) => id === action.incident.id)) return state
      return { ...state, incidents: [action.incident, ...state.incidents] }
    case 'status':
      if (!statuses.includes(action.status)) return state
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.id === action.id ? { ...incident, status: action.status } : incident),
      }
    case 'transfer':
      if (!state.incidents.some(({ id }) => id === action.id) ||
        state.workOrders.some(({ id, incidentId }) => incidentId === action.id || id === action.workOrderId)) return state
      return {
        ...state,
        workOrders: [{ id: action.workOrderId, incidentId: action.id, createdAt: action.createdAt }, ...state.workOrders],
      }
  }
}

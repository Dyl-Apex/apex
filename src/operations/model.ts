export const statuses = ['Open', 'Dispatched', 'Resolved'] as const
export const priorities = ['Standard', 'Urgent'] as const
export const workOrderStatuses = ['Queued', 'In progress', 'Completed'] as const
export const eventTypes = ['incident-created', 'incident-edited', 'incident-status', 'shop-transfer', 'work-order-status'] as const

export type Status = (typeof statuses)[number]
export type Priority = (typeof priorities)[number]
export type WorkOrderStatus = (typeof workOrderStatuses)[number]
export type IncidentInput = { unit: string; location: string; notes: string; priority: Priority }
export type Incident = IncidentInput & { id: string; status: Status; createdAt: string }
export type WorkOrder = { id: string; incidentId: string; createdAt: string; status: WorkOrderStatus }
export type OperationEvent = {
  id: string
  type: (typeof eventTypes)[number]
  // Incident ID, except work-order-status events which refer to the order ID.
  recordId: string
  createdAt: string
  description: string
}
export type Operations = { incidents: Incident[]; workOrders: WorkOrder[]; events: OperationEvent[] }

export type Operation =
  | { type: 'create'; incident: Incident }
  | { type: 'edit'; id: string; input: IncidentInput; createdAt: string }
  | { type: 'status'; id: string; status: Status; createdAt: string }
  | { type: 'transfer'; id: string; workOrderId: string; createdAt: string }
  | { type: 'work-order-status'; id: string; status: WorkOrderStatus; createdAt: string }

export function validRecordId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9-]{1,40}$/.test(value)
}

export function validTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function validateIncident(input: IncidentInput) {
  if (!input || typeof input !== 'object') return 'Enter incident details.'
  if (typeof input.unit !== 'string' || !input.unit.trim() || input.unit.trim().length > 32) return 'Enter a unit ID of 1–32 characters.'
  if (typeof input.location !== 'string' || !input.location.trim() || input.location.trim().length > 120) return 'Enter a location of 1–120 characters.'
  if (typeof input.notes !== 'string' || input.notes.length > 600) return 'Keep notes to 600 characters or fewer.'
  if (!priorities.includes(input.priority)) return 'Choose a valid priority.'
  return null
}

function normalized(input: IncidentInput): IncidentInput {
  return { unit: input.unit.trim(), location: input.location.trim(), notes: input.notes.trim(), priority: input.priority }
}

function withEvent(state: Operations, changes: Partial<Operations>, event: Omit<OperationEvent, 'id'>): Operations {
  // Array order records operation order even when timestamps are equal or clocks move.
  // Generate within the reducer so a retry/no-op cannot append a separate event.
  let sequence = state.events.length + 1
  const eventIds = new Set(state.events.map(({ id }) => id))
  while (eventIds.has(`EVT-${sequence}`)) sequence += 1
  return { ...state, ...changes, events: [...state.events, { ...event, id: `EVT-${sequence}` }] }
}

// Prototype policy: resolved incidents may transfer, a transfer preserves incident
// status, and both incidents and work orders may reopen. Each incident transfers once.
export function operationsReducer(state: Operations, action: Operation): Operations {
  if (!action || typeof action !== 'object') return state
  if (action.type === 'create') {
    const incident = action.incident
    if (validateIncident(incident) || !validRecordId(incident.id) || !validTimestamp(incident.createdAt) ||
      !statuses.includes(incident.status) || state.incidents.some(({ id }) => id === incident.id)) return state
    const created = { ...normalized(incident), id: incident.id, status: incident.status, createdAt: incident.createdAt }
    return withEvent(state, { incidents: [created, ...state.incidents] }, {
      type: 'incident-created', recordId: incident.id, createdAt: incident.createdAt, description: `Created incident for ${created.unit}.`,
    })
  }
  if (!('id' in action) || !validRecordId(action.id) || !('createdAt' in action) || !validTimestamp(action.createdAt)) return state
  if (action.type === 'work-order-status') {
    const order = state.workOrders.find(({ id }) => id === action.id)
    if (!order || !workOrderStatuses.includes(action.status) || order.status === action.status) return state
    return withEvent(state, { workOrders: state.workOrders.map(item => item.id === order.id ? { ...item, status: action.status } : item) }, {
      type: 'work-order-status', recordId: order.id, createdAt: action.createdAt, description: `Work order ${order.id}: ${order.status} → ${action.status}.`,
    })
  }
  const incident = state.incidents.find(({ id }) => id === action.id)
  if (!incident) return state
  switch (action.type) {
    case 'edit': {
      if (validateIncident(action.input)) return state
      const input = normalized(action.input)
      if (incident.unit === input.unit && incident.location === input.location && incident.notes === input.notes && incident.priority === input.priority) return state
      return withEvent(state, { incidents: state.incidents.map(item => item.id === incident.id ? { ...item, ...input } : item) }, {
        type: 'incident-edited', recordId: incident.id, createdAt: action.createdAt, description: `Updated incident details for ${input.unit}.`,
      })
    }
    case 'status':
      if (!statuses.includes(action.status) || incident.status === action.status) return state
      return withEvent(state, { incidents: state.incidents.map(item => item.id === incident.id ? { ...item, status: action.status } : item) }, {
        type: 'incident-status', recordId: incident.id, createdAt: action.createdAt, description: `${incident.unit}: ${incident.status} → ${action.status}.`,
      })
    case 'transfer':
      if (!validRecordId(action.workOrderId) || state.workOrders.some(({ id, incidentId }) => incidentId === action.id || id === action.workOrderId)) return state
      return withEvent(state, { workOrders: [{ id: action.workOrderId, incidentId: action.id, createdAt: action.createdAt, status: 'Queued' }, ...state.workOrders] }, {
        type: 'shop-transfer', recordId: incident.id, createdAt: action.createdAt, description: `Transferred ${incident.unit} to Shop work order ${action.workOrderId}.`,
      })
    default:
      return state
  }
}

import { priorities, statuses, validateIncident, workOrderStatuses, eventTypes } from '@/operations/model'
import type { Incident, OperationEvent, Operations, WorkOrder } from '@/operations/model'
import { demoOperations } from './demo'

// Retain the original key so old snapshots are upgraded rather than abandoned.
export const storageKey = 'apex-command-centre:v1'
export const snapshotVersion = 2
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function date(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}
function id(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9-]{1,40}$/.test(value)
}
function incident(value: unknown): value is Incident {
  return record(value) && id(value.id) && date(value.createdAt) &&
    typeof value.unit === 'string' && typeof value.location === 'string' && typeof value.notes === 'string' &&
    priorities.some(priority => priority === value.priority) && statuses.some(status => status === value.status) &&
    !validateIncident(value as Incident)
}
function workOrder(value: unknown, legacy: boolean): value is WorkOrder {
  return record(value) && id(value.id) && id(value.incidentId) && date(value.createdAt) &&
    (legacy || workOrderStatuses.some(status => status === value.status))
}
function operationEvent(value: unknown): value is OperationEvent {
  return record(value) && id(value.id) && id(value.recordId) && date(value.createdAt) &&
    eventTypes.some(type => type === value.type) &&
    typeof value.description === 'string' && value.description.trim().length > 0 && value.description.length <= 600
}
export function parseSnapshot(raw: string): Operations {
  const value: unknown = JSON.parse(raw)
  if (!record(value) || ![1, snapshotVersion].includes(value.version as number) ||
    !Array.isArray(value.incidents) || !value.incidents.every(incident) ||
    !Array.isArray(value.workOrders) || !value.workOrders.every(order => workOrder(order, value.version === 1)) ||
    (value.version === snapshotVersion && (!Array.isArray(value.events) || !value.events.every(operationEvent)))) {
    throw new Error('Invalid or unsupported snapshot')
  }
  const incidents = value.incidents as Incident[]
  const workOrders: WorkOrder[] = (value.workOrders as WorkOrder[]).map(order => ({
    id: order.id, incidentId: order.incidentId, createdAt: order.createdAt,
    status: value.version === 1 ? 'Queued' : order.status,
  }))
  const events: OperationEvent[] = value.version === 1 ? [] : value.events as OperationEvent[]
  const incidentsById = new Set(incidents.map(item => item.id))
  const ordersById = new Set(workOrders.map(item => item.id))
  const transferredIncidents = new Set(workOrders.map(item => item.incidentId))
  if (incidentsById.size !== incidents.length || ordersById.size !== workOrders.length ||
    new Set(workOrders.map(order => order.incidentId)).size !== workOrders.length ||
    workOrders.some(order => !incidentsById.has(order.incidentId)) ||
    new Set(events.map(event => event.id)).size !== events.length ||
    events.some(event => !(event.type === 'work-order-status' ? ordersById : incidentsById).has(event.recordId) ||
      (event.type === 'shop-transfer' && !transferredIncidents.has(event.recordId)))) {
    throw new Error('Invalid workflow links')
  }
  return { incidents, workOrders, events }
}
export function loadOperations() {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(storageKey)
    return { state: raw === null ? structuredClone(demoOperations) : parseSnapshot(raw), warning: '', raw }
  } catch {
    return { state: structuredClone(demoOperations), warning: 'Saved data could not be loaded. Starter records are displayed. Edits replace an invalid snapshot; unsaved changes cannot survive reload.', raw }
  }
}
export class StorageConflict extends Error {
  constructor() { super('Another tab changed saved data. Reload before editing to avoid overwriting it.') }
}
export function saveOperations(state: Operations, expectedRaw?: string | null) {
  if (expectedRaw !== undefined && window.localStorage.getItem(storageKey) !== expectedRaw) throw new StorageConflict()
  const raw = JSON.stringify({ version: snapshotVersion, ...state })
  window.localStorage.setItem(storageKey, raw)
  return raw
}

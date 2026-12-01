import { priorities, statuses, validateIncident } from '@/operations/model'
import type { Incident, Operations, WorkOrder } from '@/operations/model'
import { demoOperations } from './demo'

const key = 'apex-command-centre:v1'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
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
    priorities.some((priority) => priority === value.priority) &&
    statuses.some((status) => status === value.status) &&
    !validateIncident(value as Incident)
}

function workOrder(value: unknown): value is WorkOrder {
  return record(value) && id(value.id) && id(value.incidentId) && date(value.createdAt)
}

export function parseSnapshot(raw: string): Operations {
  const value: unknown = JSON.parse(raw)
  if (!record(value) || value.version !== 1 || !Array.isArray(value.incidents) ||
    !value.incidents.every(incident) || !Array.isArray(value.workOrders) || !value.workOrders.every(workOrder)) {
    throw new Error('Invalid snapshot')
  }
  const incidents = value.incidents as Incident[]
  const workOrders = value.workOrders as WorkOrder[]
  const incidentsById = new Set(incidents.map(({ id }) => id))
  if (incidentsById.size !== incidents.length ||
    new Set(workOrders.map(({ id }) => id)).size !== workOrders.length ||
    new Set(workOrders.map(({ incidentId }) => incidentId)).size !== workOrders.length ||
    workOrders.some(({ incidentId }) => !incidentsById.has(incidentId))) {
    throw new Error('Invalid workflow links')
  }
  return { incidents, workOrders }
}

export function loadOperations() {
  try {
    const raw = window.localStorage.getItem(key)
    return { state: raw === null ? demoOperations : parseSnapshot(raw), warning: '' }
  } catch {
    return { state: demoOperations, warning: 'Saved data could not be loaded. Sample records are displayed.' }
  }
}

export function saveOperations(state: Operations) {
  window.localStorage.setItem(key, JSON.stringify({ version: 1, ...state }))
}

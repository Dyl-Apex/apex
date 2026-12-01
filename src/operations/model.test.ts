import { describe, expect, it } from 'vitest'
import { demoOperations } from '@/data/demo'
import { parseSnapshot } from '@/data/storage'
import { operationsReducer, validateIncident } from './model'

describe('OTR to Shop workflow', () => {
  const incident = { ...demoOperations.incidents[0], id: 'OTR-TEST' }
  const createdAt = '2026-12-01T16:00:00Z'

  it('creates, updates and transfers an incident once', () => {
    const created = operationsReducer(demoOperations, { type: 'create', incident })
    const updated = operationsReducer(created, { type: 'status', id: incident.id, status: 'Dispatched' })
    const transferred = operationsReducer(updated, { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    expect(transferred.incidents[0].status).toBe('Dispatched')
    expect(transferred.workOrders[0]).toEqual({ id: 'WO-TEST', incidentId: incident.id, createdAt })
    expect(operationsReducer(transferred, { type: 'transfer', id: incident.id, workOrderId: 'WO-OTHER', createdAt })).toBe(transferred)
    expect(parseSnapshot(JSON.stringify({ version: 1, ...transferred }))).toEqual(transferred)
  })

  it('rejects invalid incidents and missing transfer sources', () => {
    expect(validateIncident({ ...incident, unit: ' ' })).toBeTruthy()
    expect(operationsReducer(demoOperations, { type: 'transfer', id: 'MISSING', workOrderId: 'WO-TEST', createdAt })).toBe(demoOperations)
  })

  it('rejects corrupt and inconsistent snapshots', () => {
    expect(() => parseSnapshot('{')).toThrow()
    expect(() => parseSnapshot(JSON.stringify({ version: 1, ...demoOperations, incidents: [] }))).toThrow()
  })
})

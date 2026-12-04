import { describe, expect, it } from 'vitest'
import { parseSnapshot } from '@/data/storage'
import { operationsReducer, validateIncident } from './model'
import type { Incident, Operation, Operations } from './model'

const createdAt = '2026-12-01T16:00:00Z'
const incident: Incident = { id: 'OTR-TEST', unit: 'TRL-482', location: 'Fictional depot', notes: 'Test repair', priority: 'Urgent', status: 'Open', createdAt }
const empty = (): Operations => ({ incidents: [], workOrders: [], events: [] })
const created = () => operationsReducer(empty(), { type: 'create', incident })

describe('OTR to Shop workflow', () => {
  it('creates, updates and transfers an incident with atomic ordered events', () => {
    const state = created()
    const updated = operationsReducer(state, { type: 'status', id: incident.id, status: 'Dispatched', createdAt })
    const transferred = operationsReducer(updated, { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    expect(transferred.incidents[0].status).toBe('Dispatched')
    expect(transferred.workOrders[0]).toEqual({ id: 'WO-TEST', incidentId: incident.id, createdAt, status: 'Queued' })
    expect(transferred.events.map(({ type }) => type)).toEqual(['incident-created', 'incident-status', 'shop-transfer'])
    expect(new Set(transferred.events.map(({ id }) => id)).size).toBe(3)
    expect(transferred.events.every(event => event.recordId === incident.id && event.createdAt === createdAt)).toBe(true)
    expect(operationsReducer(transferred, { type: 'transfer', id: incident.id, workOrderId: 'WO-OTHER', createdAt })).toBe(transferred)
    expect(state.incidents[0].status).toBe('Open')
    expect(parseSnapshot(JSON.stringify({ version: 2, ...transferred }))).toEqual(transferred)
  })

  it('edits and normalizes details while preserving identity, timing, status and handoff', () => {
    const state = operationsReducer(created(), { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    const input = { unit: ' TRL-NEW ', location: ' New fictional depot ', notes: ' Revised repair ', priority: 'Standard' as const }
    const edited = operationsReducer(state, { type: 'edit', id: incident.id, input, createdAt })
    expect(edited.incidents[0]).toEqual({ ...incident, unit: 'TRL-NEW', location: 'New fictional depot', notes: 'Revised repair', priority: 'Standard' })
    expect(edited.workOrders).toBe(state.workOrders)
    expect(edited.events.at(-1)?.type).toBe('incident-edited')
    expect(operationsReducer(edited, { type: 'edit', id: incident.id, input, createdAt })).toBe(edited)
    expect(state.incidents[0]).toEqual(incident)
  })

  it('keeps resolved transfers, unchanged incident status and reopening explicit', () => {
    const resolved = operationsReducer(created(), { type: 'status', id: incident.id, status: 'Resolved', createdAt })
    const transferred = operationsReducer(resolved, { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    expect(transferred.incidents[0].status).toBe('Resolved')
    expect(transferred.workOrders).toHaveLength(1)
    const reopened = operationsReducer(transferred, { type: 'status', id: incident.id, status: 'Open', createdAt })
    expect(reopened.incidents[0].status).toBe('Open')
    expect(reopened.workOrders).toBe(transferred.workOrders)
  })

  it('updates order lifecycle with an order-specific event and permits reopening', () => {
    let state = operationsReducer(created(), { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    for (const status of ['In progress', 'Completed', 'Queued'] as const) {
      const next = operationsReducer(state, { type: 'work-order-status', id: 'WO-TEST', status, createdAt })
      expect(next.workOrders[0].status).toBe(status)
      expect(next.incidents).toBe(state.incidents)
      expect(next.events.at(-1)).toMatchObject({ type: 'work-order-status', recordId: 'WO-TEST', createdAt })
      state = next
    }
    expect(operationsReducer(state, { type: 'work-order-status', id: 'WO-TEST', status: 'Queued', createdAt })).toBe(state)
  })

  it('rejects malformed creation fields, duplicate IDs and invalid initial metadata', () => {
    const state = created()
    const invalid = [null, { ...incident, unit: 12 }, { ...incident, location: ' ' }, { ...incident, notes: 'x'.repeat(601) },
      { ...incident, priority: 'Critical' }, { ...incident, status: 'Bogus' }, { ...incident, id: 'bad/id' }, { ...incident, createdAt: 'not a date' }]
    const baseline = empty()
    for (const value of invalid) expect(operationsReducer(baseline, { type: 'create', incident: value } as Operation)).toBe(baseline)
    expect(operationsReducer(state, { type: 'create', incident })).toBe(state)
    expect(validateIncident({ ...incident, unit: ' ' })).toBeTruthy()
  })

  it('rejects missing records, invalid IDs, timestamps, status and edit input without events', () => {
    const state = created()
    const invalid: unknown[] = [null, { type: 'unknown' },
      { type: 'status', id: incident.id, status: 'Dispatched' },
      { type: 'status', id: incident.id, status: 'Dispatched', createdAt: 'bad' },
      { type: 'status', id: incident.id, status: 'Bogus', createdAt },
      { type: 'status', id: 'MISSING', status: 'Resolved', createdAt },
      { type: 'status', id: 'bad/id', status: 'Resolved', createdAt },
      { type: 'edit', id: incident.id, input: null, createdAt },
      { type: 'edit', id: incident.id, input: { ...incident, priority: 'Critical' }, createdAt },
      { type: 'transfer', id: incident.id, workOrderId: 'bad/id', createdAt },
      { type: 'transfer', id: 'MISSING', workOrderId: 'WO-TEST', createdAt },
      { type: 'work-order-status', id: 'MISSING', status: 'Completed', createdAt }]
    for (const action of invalid) expect(operationsReducer(state, action as Operation)).toBe(state)
    expect(state.events).toHaveLength(1)
  })

  it('rejects repeated or colliding handoffs and invalid order status without extra events', () => {
    const other = { ...incident, id: 'OTR-OTHER' }
    let state = operationsReducer(created(), { type: 'create', incident: other })
    state = operationsReducer(state, { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    const invalid: unknown[] = [
      { type: 'transfer', id: other.id, workOrderId: 'WO-TEST', createdAt },
      { type: 'transfer', id: incident.id, workOrderId: 'WO-OTHER', createdAt },
      { type: 'work-order-status', id: 'WO-TEST', status: 'Invalid', createdAt },
      { type: 'work-order-status', id: 'WO-TEST', status: 'Completed', createdAt: 'bad' }]
    for (const action of invalid) expect(operationsReducer(state, action as Operation)).toBe(state)
    expect(state.workOrders).toHaveLength(1)
  })

  it('preserves event execution order with equal or decreasing clocks and nonsequential hydrated IDs', () => {
    const state = created()
    state.events[0] = { ...state.events[0], id: 'EVT-2' }
    const next = operationsReducer(state, { type: 'status', id: incident.id, status: 'Dispatched', createdAt: '2026-11-01T16:00:00Z' })
    expect(next.events.map(({ id }) => id)).toEqual(['EVT-2', 'EVT-3'])
    expect(next.events[1].type).toBe('incident-status')
  })

  it('rejects corrupt and inconsistent snapshots', () => {
    const state = operationsReducer(created(), { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt })
    expect(() => parseSnapshot('{')).toThrow()
    expect(() => parseSnapshot(JSON.stringify({ version: 2, ...state, incidents: [] }))).toThrow()
  })
})

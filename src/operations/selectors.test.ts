import { describe, expect, it } from 'vitest'
import type { Operations } from './model'
import { operationsReducer } from './model'
import { selectOperationsSummary } from './selectors'

const initial: Operations = {
  incidents: [{ id: 'OTR-1', unit: 'FICTIONAL-1', location: 'Sample depot', notes: '', priority: 'Urgent', status: 'Open', createdAt: '2026-12-05T00:00:00Z' }],
  workOrders: [], events: [],
}

describe('local operations summaries', () => {
  it('derives active calls, urgent follow-up and unfinished orders through the linked lifecycle', () => {
    const createdAt = '2026-12-05T01:00:00Z'
    const transferred = operationsReducer(initial, { type: 'transfer', id: 'OTR-1', workOrderId: 'WO-1', createdAt })
    expect(selectOperationsSummary(transferred)).toEqual({ activeIncidents: initial.incidents, urgentIncidents: initial.incidents, unfinishedWorkOrders: transferred.workOrders })
    const completed = operationsReducer(transferred, { type: 'work-order-status', id: 'WO-1', status: 'Completed', createdAt })
    expect(selectOperationsSummary(completed).unfinishedWorkOrders).toEqual([])
    expect(selectOperationsSummary(completed).activeIncidents).toHaveLength(1)
    const resolved = operationsReducer(completed, { type: 'status', id: 'OTR-1', status: 'Resolved', createdAt })
    expect(selectOperationsSummary(resolved)).toEqual({ activeIncidents: [], urgentIncidents: [], unfinishedWorkOrders: [] })
    expect(resolved.workOrders).toHaveLength(1)
    expect(initial.incidents[0].status).toBe('Open')
  })
  it('has no fictional baseline or retained derived state for empty records', () => {
    expect(selectOperationsSummary({ incidents: [], workOrders: [], events: [] })).toEqual({ activeIncidents: [], urgentIncidents: [], unfinishedWorkOrders: [] })
  })
})

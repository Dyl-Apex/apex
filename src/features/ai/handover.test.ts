import { describe, expect, it } from 'vitest'
import { demoOperations } from '@/data/demo'
import { createHandover } from './handover'

describe('template handover', () => {
  it('includes only active urgent incidents and unfinished orders with traceable IDs', () => {
    const urgent = { ...demoOperations.incidents[0], id: 'OTR-A', createdAt: '2026-12-01T10:00:00Z' }
    const state = { ...demoOperations,
      incidents: [
        { ...urgent, id: 'OTR-RESOLVED', status: 'Resolved' as const },
        { ...urgent, id: 'OTR-STANDARD', priority: 'Standard' as const },
        { ...urgent, id: 'OTR-B', createdAt: '2026-12-01T11:00:00Z' }, urgent,
      ],
      workOrders: [
        { id: 'WO-DONE', incidentId: urgent.id, createdAt: urgent.createdAt, status: 'Completed' as const },
        { id: 'WO-OPEN', incidentId: 'OTR-B', createdAt: urgent.createdAt, status: 'In progress' as const },
      ],
    }
    const before = JSON.stringify(state)
    const brief = createHandover(state)
    expect(brief.activeCount).toBe(3)
    expect(brief.urgent.map(item => item.id)).toEqual(['OTR-A', 'OTR-B'])
    expect(brief.orders.map(item => item.id)).toEqual(['WO-OPEN'])
    expect(brief.completedCount).toBe(1)
    expect(JSON.stringify(state)).toBe(before)
    expect(createHandover(state)).toEqual(brief)
  })

  it('does not invent tasks for empty records', () => {
    expect(createHandover({ ...demoOperations, incidents: [], workOrders: [] })).toEqual({
      activeCount: 0, urgent: [], orders: [], completedCount: 0,
    })
  })
})

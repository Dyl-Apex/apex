import { describe, expect, it } from 'vitest'
import type { OperationEvent, Operations } from '@/operations/model'
import { eventPath, operationalPriorities, recentEvents, utcDailyEvents } from './operational-history'

const state: Operations = {
  incidents: [{ id: 'OTR-1', unit: 'TR-1', location: 'Calgary', notes: '', priority: 'Standard', status: 'Open', createdAt: '2026-12-01T00:00:00Z' }],
  workOrders: [], events: [],
}
const event = (id: string, createdAt: string, type: OperationEvent['type'] = 'incident-created', recordId = 'OTR-1'): OperationEvent => ({ id, createdAt, type, recordId, description: 'Local action' })

describe('operational activity and priorities', () => {
  it('retains operation order when the clock moves backwards', () => {
    const events = [event('EVT-1', '2026-12-05T12:00:00Z'), event('EVT-2', '2026-12-05T11:00:00Z')]
    expect(recentEvents(events).map(item => item.id)).toEqual(['EVT-2', 'EVT-1'])
    expect(events[0].id).toBe('EVT-1')
  })
  it('buckets events by UTC day and includes only the last seven calendar days', () => {
    const counts = utcDailyEvents([
      event('EVT-1', '2026-11-28T23:59:59Z'), event('EVT-2', '2026-11-29T00:00:00Z'),
      event('EVT-3', '2026-12-06T00:30:00+08:00'), event('EVT-4', '2026-12-06T00:00:00Z'),
    ], new Date('2026-12-05T23:00:00Z'))
    expect(counts).toHaveLength(7)
    expect(counts[0]).toEqual({ day: '2026-11-29', count: 1 })
    expect(counts[6]).toEqual({ day: '2026-12-05', count: 1 })
    expect(counts.reduce((total, day) => total + day.count, 0)).toBe(2)
  })
  it('links event types to existing exact records and recovers from missing records', () => {
    const linked = { ...state, workOrders: [{ id: 'WO-1', incidentId: 'OTR-1', status: 'Queued' as const, createdAt: '2026-12-01T00:00:00Z' }] }
    expect(eventPath(event('EVT-1', '', 'incident-edited'), linked)).toBe('/otr/OTR-1')
    expect(eventPath(event('EVT-2', '', 'shop-transfer'), linked)).toBe('/shop/WO-1')
    expect(eventPath(event('EVT-3', '', 'work-order-status', 'WO-1'), linked)).toBe('/shop/WO-1')
    expect(eventPath(event('EVT-4', '', 'work-order-status', 'WO-MISSING'), linked)).toBeNull()
  })
  it('removes handoff/completion/resolution exceptions and preserves urgent follow-up', () => {
    expect(operationalPriorities(state).map(item => item.path)).toEqual(['/otr/OTR-1'])
    const linked: Operations = { ...state, workOrders: [{ id: 'WO-1', incidentId: 'OTR-1', status: 'Queued', createdAt: '2026-12-01T00:00:00Z' }] }
    expect(operationalPriorities(linked).map(item => item.path)).toEqual(['/shop/WO-1'])
    expect(operationalPriorities({ ...linked, workOrders: [{ ...linked.workOrders[0], status: 'Completed' }] })).toEqual([])
    expect(operationalPriorities({ ...state, incidents: [{ ...state.incidents[0], status: 'Resolved', priority: 'Urgent' }] })).toEqual([])
    expect(operationalPriorities({ ...linked, incidents: [{ ...state.incidents[0], priority: 'Urgent' }] })[0].detail).toContain('handoff linked')
  })
})

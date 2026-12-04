import { describe, expect, it } from 'vitest'
import type { Operations } from '@/operations/model'
import { operationalPriorities } from './priorities'

const state: Operations = {
  incidents: [{ id: 'OTR-1', unit: 'TR-1', location: 'Calgary', notes: '', priority: 'Standard', status: 'Open', createdAt: '2026-12-01T00:00:00Z' }],
  workOrders: [], events: [],
}
describe('operational priorities', () => {
  it('removes handoff/completion/resolution exceptions and preserves urgent follow-up', () => {
    expect(operationalPriorities(state).map(item => item.path)).toEqual(['/otr/OTR-1'])
    const linked: Operations = { ...state, workOrders: [{ id: 'WO-1', incidentId: 'OTR-1', status: 'Queued', createdAt: '2026-12-01T00:00:00Z' }] }
    expect(operationalPriorities(linked).map(item => item.path)).toEqual(['/shop/WO-1'])
    expect(operationalPriorities({ ...linked, workOrders: [{ ...linked.workOrders[0], status: 'Completed' }] })).toEqual([])
    expect(operationalPriorities({ ...state, incidents: [{ ...state.incidents[0], status: 'Resolved', priority: 'Urgent' }] })).toEqual([])
    expect(operationalPriorities({ ...linked, incidents: [{ ...state.incidents[0], priority: 'Urgent' }] })[0].detail).toContain('handoff linked')
  })
})

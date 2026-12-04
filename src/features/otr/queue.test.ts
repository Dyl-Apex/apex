import { describe, expect, it } from 'vitest'
import type { Incident } from '@/operations/model'
import { selectIncidents } from './queue'

const incidents: Incident[] = [
  { id: 'OTR-B', unit: 'TR-2', location: 'Calgary', notes: '', priority: 'Standard', status: 'Open', createdAt: '2026-12-01T10:00:00Z' },
  { id: 'OTR-C', unit: 'TR-1', location: 'Edmonton', notes: '', priority: 'Urgent', status: 'Resolved', createdAt: '2026-12-02T10:00:00Z' },
  { id: 'OTR-A', unit: 'TR-3', location: 'Calgary', notes: '', priority: 'Urgent', status: 'Dispatched', createdAt: '2026-12-01T10:00:00Z' },
]

describe('incident queue selection', () => {
  it('combines search and urgent/active filters without mutating source order', () => {
    expect(selectIncidents(incidents, 'urgent', ' CALGARY ', 'newest').map(item => item.id)).toEqual(['OTR-A'])
    expect(selectIncidents(incidents, 'active', 'tr-2', 'newest').map(item => item.id)).toEqual(['OTR-B'])
    expect(selectIncidents(incidents, null, 'missing', 'newest')).toEqual([])
    expect(incidents.map(item => item.id)).toEqual(['OTR-B', 'OTR-C', 'OTR-A'])
  })
  it('sorts dates and priorities with a stable ID tie-breaker', () => {
    expect(selectIncidents(incidents, null, '', 'newest').map(item => item.id)).toEqual(['OTR-C', 'OTR-A', 'OTR-B'])
    expect(selectIncidents(incidents, null, '', 'oldest').map(item => item.id)).toEqual(['OTR-A', 'OTR-B', 'OTR-C'])
    expect(selectIncidents(incidents, null, '', 'priority').map(item => item.id)).toEqual(['OTR-C', 'OTR-A', 'OTR-B'])
  })
})

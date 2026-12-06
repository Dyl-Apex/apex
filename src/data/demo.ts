import type { Operations } from '@/operations/model'

// Static sample jobs supplement the editable browser-local OTR/Shop records.
// Keep these baselines shared by the dashboard summaries and application cards.
export const sampleSummary = { workOrders: 127, shopJobs: 17, openCalls: 10, overdue: 5, unitsInService: 348 }

// Six fictional prior-day counts. Sparklines append the current domain count;
// these samples are illustrations, not a history of the browser's local edits.
export const sampleKpiHistory = {
  workOrders: [112, 116, 114, 120, 119, 124],
  openCalls: [16, 15, 17, 14, 15, 13],
  overdue: [4, 5, 4, 5, 7, 5],
  unitsInService: [336, 339, 338, 342, 341, 345],
} as const

export type RailSample =
  | { unit: string; status: 'Check required'; readings: { temperatureC: number; fuelPercent: number } }
  | { unit: string; status: 'Rail hold'; detail: string }

export const railSamples: RailSample[] = [
  { unit: 'RF-118', detail: 'Repair complete · Railroad confirmation pending', status: 'Rail hold' },
  { unit: 'RF-207', readings: { temperatureC: -12, fuelPercent: 24 }, status: 'Check required' },
  { unit: 'RF-309', detail: 'Inspection complete · Release confirmation pending', status: 'Rail hold' },
]

export const demoOperations: Operations = {
  events: [],
  incidents: [
    { id: 'OTR-1042', unit: 'TRL-482', location: 'Highway 2, near Red Deer, AB', notes: 'Driver reported a loss of air pressure. Awaiting a service provider.', priority: 'Urgent', status: 'Open', createdAt: '2026-12-01T15:30:00Z' },
    { id: 'OTR-1041', unit: 'TRL-206', location: 'Calgary, AB', notes: 'Roadside tire service dispatched.', priority: 'Standard', status: 'Dispatched', createdAt: '2026-12-01T14:45:00Z' },
    { id: 'OTR-1040', unit: 'TRL-315', location: 'Medicine Hat, AB', notes: 'Temporary repair complete. Follow-up inspection booked.', priority: 'Standard', status: 'Resolved', createdAt: '2026-12-01T13:10:00Z' },
  ],
  workOrders: [{ id: 'WO-302', incidentId: 'OTR-1040', status: 'Queued', createdAt: '2026-12-01T15:00:00Z' }],
}

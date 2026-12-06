import { describe, expect, it } from 'vitest'
import { demoOperations } from '@/data/demo'
import { operationsReducer, type Operations } from '@/operations/model'
import { reportCsv, reportFilters, selectReport } from './report-data'

const now = new Date('2026-12-06T12:00:00Z')
const empty: Operations = { incidents: [], workOrders: [], events: [] }
const incident = { ...demoOperations.incidents[0], id: 'OTR-TEST', createdAt: '2026-11-30T00:00:00Z' }

describe('operational report cohorts', () => {
  it('includes the complete UTC start/end days and excludes older/future records', () => {
    const state: Operations = { ...empty, incidents: [incident,
      { ...incident, id: 'OTR-OLD', createdAt: '2026-11-29T23:59:59.999Z' },
      { ...incident, id: 'OTR-END', createdAt: '2026-12-07T01:59:59.999+02:00' },
      { ...incident, id: 'OTR-LAST', createdAt: '2026-12-06T23:59:59.999Z' },
      { ...incident, id: 'OTR-FUTURE', createdAt: '2026-12-07T00:00:00Z' },
    ] }
    const report = selectReport(state, '7', 'otr', now)
    expect(report.rows.map(row => row.id)).toEqual(['OTR-END', 'OTR-LAST', 'OTR-TEST'])
    expect(report.from).toBe('2026-11-30')
    expect(report.through).toBe('2026-12-06')
  })
  it('reports current states and independent order/event cohorts without sample baselines', () => {
    let state = operationsReducer(empty, { type: 'create', incident: { ...incident, createdAt: '2026-10-01T00:00:00Z' } })
    state = operationsReducer(state, { type: 'transfer', id: incident.id, workOrderId: 'WO-TEST', createdAt: '2026-12-06T01:00:00Z' })
    state = operationsReducer(state, { type: 'work-order-status', id: 'WO-TEST', status: 'Completed', createdAt: '2026-12-06T02:00:00Z' })
    const report = selectReport(state, '7', 'shop', now)
    expect(report.incidents).toBe(0)
    expect(report.orders).toBe(1)
    expect(report.completed).toBe(1)
    expect(report.unfinished).toBe(0)
    expect(report.events.map(event => event.type)).toEqual(['work-order-status', 'shop-transfer'])
    expect(report.rows[0]).toMatchObject({ unit: incident.unit, incidentId: incident.id, path: '/shop/WO-TEST' })
    expect(selectReport(state, '7', 'otr', now).events).toEqual([])
    expect(selectReport(state, 'all', 'otr', now).active).toBe(1)
  })
  it('defaults unknown URL filters safely and handles empty records', () => {
    expect(reportFilters(new URLSearchParams('period=nope&app=rail'))).toEqual({ period: 'all', application: 'all' })
    expect(selectReport(empty, '30', 'all', now)).toMatchObject({ rows: [], events: [], incidents: 0, orders: 0, active: 0, urgent: 0 })
  })
  it('quotes CSV delimiters/newlines and neutralises formula-like user cells', () => {
    const report = selectReport({ ...empty, incidents: [{ ...incident, unit: '=1+1', location: 'Depot, "North"\nGate', notes: 'private note' }] }, 'all', 'all', now)
    const csv = reportCsv(report.rows)
    expect(csv).toContain('"\'=1+1"')
    expect(csv).toContain('"Depot, ""North""\nGate"')
    expect(csv).toContain('"2026-11-30T00:00:00.000Z"')
    expect(csv).not.toContain('private note')
    expect(reportCsv([{ ...report.rows[0], unit: '  +SUM(1)', location: '\t@formula' }])).toContain('"\'  +SUM(1)"')
    expect(reportCsv([{ ...report.rows[0], unit: '  +SUM(1)', location: '\t@formula' }])).toContain('"\'\t@formula"')
    expect(reportCsv([])).toContain('Current status')
  })
})

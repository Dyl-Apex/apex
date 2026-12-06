import type { Operations, OperationEvent } from '@/operations/model'
import { isActiveIncident, isUnfinishedWorkOrder } from '@/operations/selectors'

export const reportPeriods = ['all', '7', '30'] as const
export const reportApplications = ['all', 'otr', 'shop'] as const
export type ReportPeriod = typeof reportPeriods[number]
export type ReportApplication = typeof reportApplications[number]
export type ReportRow = {
  application: 'OTR' | 'Shop'
  id: string
  unit: string
  location: string
  priority: string
  status: string
  createdAt: string
  incidentId: string
  path: string
}

export function reportFilters(query: URLSearchParams) {
  return {
    period: reportPeriods.find(value => value === query.get('period')) ?? 'all',
    application: reportApplications.find(value => value === query.get('app')) ?? 'all',
  }
}

export function selectReport(state: Operations, period: ReportPeriod, application: ReportApplication, through: Date) {
  // Date filters select creation/action cohorts, never reconstruct past statuses.
  const end = Date.UTC(through.getUTCFullYear(), through.getUTCMonth(), through.getUTCDate() + 1)
  const start = period === 'all' ? -Infinity : end - Number(period) * 86400000
  const inPeriod = (createdAt: string) => {
    const timestamp = Date.parse(createdAt)
    return timestamp >= start && timestamp < end
  }
  const incidents = application === 'shop' ? [] : state.incidents.filter(item => inPeriod(item.createdAt))
  const orders = application === 'otr' ? [] : state.workOrders.filter(item => inPeriod(item.createdAt))
  const incidentsById = new Map(state.incidents.map(item => [item.id, item]))
  const rows: ReportRow[] = [
    ...incidents.map(item => ({ application: 'OTR' as const, ...item, incidentId: item.id, path: `/otr/${item.id}` })),
    ...orders.map(order => {
      const source = incidentsById.get(order.incidentId)
      return { application: 'Shop' as const, ...order, unit: source?.unit ?? 'Source unavailable', location: source?.location ?? '', priority: source?.priority ?? '', path: `/shop/${order.id}` }
    }),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id))
  const eventApplication = (event: OperationEvent) => event.type === 'shop-transfer' || event.type === 'work-order-status' ? 'shop' : 'otr'
  const events = state.events.filter(event => inPeriod(event.createdAt) && (application === 'all' || eventApplication(event) === application))
  return {
    rows, events: events.slice().reverse(),
    incidents: incidents.length,
    active: incidents.filter(isActiveIncident).length,
    urgent: incidents.filter(item => isActiveIncident(item) && item.priority === 'Urgent').length,
    orders: orders.length,
    unfinished: orders.filter(isUnfinishedWorkOrder).length,
    completed: orders.filter(item => item.status === 'Completed').length,
    from: period === 'all' ? null : new Date(start).toISOString().slice(0, 10),
    through: new Date(end - 1).toISOString().slice(0, 10),
  }
}

function csvCell(value: string) {
  // Quoting handles delimiters; prefix formula-like user text for spreadsheet safety.
  const safe = /^[\s]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function reportCsv(rows: ReportRow[]) {
  const header = ['Application', 'Reference', 'Unit', 'Location', 'Priority', 'Current status', 'Created (UTC)', 'Source incident']
  return '\uFEFF' + [header, ...rows.map(row => [row.application, row.id, row.unit, row.location, row.priority, row.status, new Date(row.createdAt).toISOString(), row.incidentId])]
    .map(cells => cells.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

import { isActiveIncident } from '@/operations/selectors'
import type { Incident } from '@/operations/model'

export function selectIncidents(incidents: Incident[], filter: string | null, search: string, sort: string) {
  const term = search.trim().toLocaleLowerCase()
  return incidents.filter(item =>
    (filter !== 'active' || isActiveIncident(item)) &&
    (filter !== 'urgent' || (isActiveIncident(item) && item.priority === 'Urgent')) &&
    (!term || `${item.unit} ${item.location}`.toLocaleLowerCase().includes(term)),
  ).sort((a, b) => {
    if (sort === 'priority' && a.priority !== b.priority) return a.priority === 'Urgent' ? -1 : 1
    const date = Date.parse(a.createdAt) - Date.parse(b.createdAt)
    return (sort === 'oldest' ? date : -date) || a.id.localeCompare(b.id)
  })
}

export function incidentLabel(id: string) {
  return id.length > 16 ? `${id.slice(0, 12)}…` : id
}

export function incidentTime(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

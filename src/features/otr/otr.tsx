import { ListFilter } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { sampleSummary } from '@/data/demo'
import type { Operations } from '@/operations/model'
import { NewIncidentLink } from './new-incident-link'
import { incidentLabel, incidentTime, selectIncidents } from './queue'

export function OtrQueue({ state }: { state: Operations }) {
  const [query, setQuery] = useSearchParams()
  const current = query.get('filter')
  const search = query.get('search') ?? ''
  const sort = query.get('sort') ?? 'newest'
  const incidents = selectIncidents(state.incidents, current, search, sort)
  function setControl(name: string, value: string) {
    setQuery(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }
  function filterQuery(filter: string) {
    const next = new URLSearchParams(query)
    if (filter) next.set('filter', filter)
    else next.delete('filter')
    return next
  }
  function filterPath(filter: string) {
    const next = filterQuery(filter)
    return `/otr${next.size ? `?${next}` : ''}`
  }
  return <>
    <div className="page-heading"><div><h1>Apex OTR</h1><p>Log roadside breakdowns, track dispatch and hand off repairs to the shop.</p></div></div>
    <p className="summary-context">This queue contains browser-local incidents, including editable starter records. Open Calls adds {sampleSummary.openCalls} fixed sample calls to active local incidents. Attention Items adds {sampleSummary.overdue} sample exceptions to urgent active local incidents; the Urgent filter shows those local incidents only. No overdue ETA is calculated.</p>
    <section className="panel" aria-labelledby="queue-title">
      <div className="panel-header queue-header"><h2 id="queue-title">Incident queue</h2><nav aria-label="Queue filters" className="filters">
        <Link aria-current={!['active', 'urgent'].includes(current ?? '') ? 'page' : undefined} to={filterPath('')}>All</Link>
        <Link aria-current={current === 'active' ? 'page' : undefined} to={filterPath('active')}>Active</Link>
        <Link aria-current={current === 'urgent' ? 'page' : undefined} to={filterPath('urgent')}>Urgent</Link>
      </nav><div className="queue-filter-control" data-filter-active={current === 'active' || current === 'urgent'} title={`Filter incidents: ${current === 'active' ? 'Active' : current === 'urgent' ? 'Urgent' : 'All'}`}>
        <ListFilter className="queue-filter-icon" aria-hidden="true" />
        <Select value={current === 'active' || current === 'urgent' ? current : 'all'} onValueChange={value => {
          if (!['all', 'active', 'urgent'].includes(value)) return
          setQuery(filterQuery(value === 'all' ? '' : value))
        }}>
          <SelectTrigger className="queue-filter-trigger" aria-label="Filter incidents"><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectGroup></SelectContent>
        </Select>
        <small className="queue-filter-focus-label" aria-hidden="true">Filter: {current === 'active' ? 'Active' : current === 'urgent' ? 'Urgent' : 'All'}</small>
      </div></div>
      <div className="queue-controls">
        <div><Label htmlFor="incident-search">Search unit or location</Label><Input id="incident-search" type="search" value={search} onChange={event => setControl('search', event.target.value)} placeholder="Unit or location" /></div>
        <div><Label htmlFor="incident-sort">Sort incidents</Label><Select value={['newest', 'oldest', 'priority'].includes(sort) ? sort : 'newest'} onValueChange={value => setControl('sort', value)}><SelectTrigger id="incident-sort"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="priority">Urgent first</SelectItem></SelectGroup></SelectContent></Select></div>
      </div>
      <p className="queue-count" role="status">{incidents.length} matching {incidents.length === 1 ? 'incident' : 'incidents'}</p>
      {incidents.length ? <>
        <div className="desktop-queue"><Table><TableHeader><TableRow><TableHead>Unit / reference</TableHead><TableHead>Location</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{incidents.map(incident => <TableRow key={incident.id}>
          <TableCell><Link className="inline-link" to={`/otr/${incident.id}`}>{incident.unit}</Link><p className="incident-meta">{incidentLabel(incident.id)}<br /><time dateTime={incident.createdAt}>{incidentTime(incident.createdAt)}</time></p></TableCell>
          <TableCell>{incident.location}</TableCell><TableCell><StatusBadge status={incident.priority} /></TableCell><TableCell><StatusBadge status={incident.status} /></TableCell>
        </TableRow>)}</TableBody></Table></div>
        <ul className="records mobile-queue">{incidents.map(incident => <li key={incident.id}><Link to={`/otr/${incident.id}`}><strong>{incident.unit}</strong><span>{incident.location}</span><span className="incident-meta">{incidentLabel(incident.id)} · <time dateTime={incident.createdAt}>{incidentTime(incident.createdAt)}</time></span></Link><div className="badges"><StatusBadge status={incident.priority} /><StatusBadge status={incident.status} /></div></li>)}</ul>
      </> : <div className="empty"><p>No incidents match your search and filter.</p><Link className="inline-link" to="/otr">Clear search and filters</Link> · <NewIncidentLink id="new-incident-otr-empty" className="inline-link">Create an incident</NewIncidentLink></div>}
    </section>
  </>
}

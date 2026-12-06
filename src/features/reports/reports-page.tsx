import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Operations } from '@/operations/model'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { WidgetSelect } from '@/components/widget-panel'
import { SelectItem } from '@/components/ui/select'
import { toast } from '@/components/ui/toast-manager'
import { EventRow } from '@/features/activity/event-row'
import { reportCsv, reportFilters, selectReport } from './report-data'
import './reports.css'

export function ReportsPage({ state }: { state: Operations }) {
  const [query, setQuery] = useSearchParams()
  const [through, setThrough] = useState(() => new Date())
  const { period, application } = reportFilters(query)
  const report = selectReport(state, period, application, through)
  function filter(key: string, value: string) {
    setQuery(previous => {
      const next = new URLSearchParams(previous)
      if (value === 'all') next.delete(key)
      else next.set(key, value)
      return next
    })
  }
  function download() {
    let url: string | undefined
    try {
      url = URL.createObjectURL(new Blob([reportCsv(report.rows)], { type: 'text/csv;charset=utf-8' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `apex-records-${application}-${period}-${report.through}.csv`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      toast.add({ title: 'Report export prepared.', description: `${report.rows.length} records in the selected scope.`, type: 'success' })
    } catch {
      toast.add({ title: 'Report could not be exported.', description: 'Your records are unchanged. Try again in this browser.', type: 'error', timeout: 0 })
    } finally {
      if (url) { const objectUrl = url; window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000) }
    }
  }
  return <div className="reports-page">
    <div className="page-heading"><div><h1>Reports</h1><p>Review OTR and Shop performance from the records in this browser.</p></div></div>
    <div className="report-toolbar">
      <WidgetSelect label="Report period" value={period} onChange={value => filter('period', value)}>
        <SelectItem value="all">All dates</SelectItem><SelectItem value="7">Last 7 UTC days</SelectItem><SelectItem value="30">Last 30 UTC days</SelectItem>
      </WidgetSelect>
      <WidgetSelect label="Report application" value={application} onChange={value => filter('app', value)}>
        <SelectItem value="all">OTR and Shop</SelectItem><SelectItem value="otr">Apex OTR</SelectItem><SelectItem value="shop">Apex Shop</SelectItem>
      </WidgetSelect>
      <Button variant="outline" onClick={() => setThrough(new Date())}>Refresh report</Button>
      <Button onClick={download} disabled={!report.rows.length}>Export records CSV</Button>
    </div>
    <p className="summary-context">{report.from ? `${report.from}–${report.through}` : `All dates through ${report.through}`} · UTC calendar dates. Record totals use creation dates and current statuses, not historical status snapshots. Actions use their own event dates. Refresh advances the reporting day.</p>
    <p className="summary-context">Browser-local records, including editable starter records. Fixed dashboard baselines, Rail samples and external services are excluded. <Link className="inline-link" to="/incoming">View sample incoming units</Link></p>
    <dl className="report-metrics" aria-label="Report totals">
      {application !== 'shop' && <><div><dt>Incidents created</dt><dd>{report.incidents}</dd></div><div><dt>Currently active</dt><dd>{report.active}</dd></div><div><dt>Active urgent</dt><dd>{report.urgent}</dd></div></>}
      {application !== 'otr' && <><div><dt>Work orders created</dt><dd>{report.orders}</dd></div><div><dt>Unfinished orders</dt><dd>{report.unfinished}</dd></div><div><dt>Completed orders</dt><dd>{report.completed}</dd></div></>}
    </dl>
    <section className="panel" aria-labelledby="report-records-title">
      <div className="panel-header"><h2 id="report-records-title">Records · {report.rows.length}</h2></div>
      {report.rows.length ? <ul className="records report-records">{report.rows.map(row => <li key={`${row.application}-${row.id}`}>
        <div><Link className="inline-link" to={row.path}><strong>{row.unit} · {row.application}</strong></Link><span>{row.location}</span><span><time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time></span><span className="report-reference">{row.id}</span></div>
        <div className="report-record-state"><StatusBadge status={row.status} />{row.priority === 'Urgent' && <StatusBadge status="Urgent" />}</div>
      </li>)}</ul> : <p className="empty">No records were created in this scope. Choose a wider period or another application.</p>}
    </section>
    <section className="panel" aria-labelledby="report-actions-title">
      <div className="panel-header"><h2 id="report-actions-title">Recorded actions · {report.events.length}</h2></div>
      <p className="sample-context">Latest 10 matching actions in operation order. Shop transfers count as Shop actions. Earlier starter history is unavailable.</p>
      {report.events.length ? <ul className="records">{report.events.slice(0, 10).map(event => <EventRow key={event.id} event={event} state={state} />)}</ul> : <p className="empty">No actions recorded in this scope. New incident and work-order changes appear here.</p>}
      <p className="report-footer"><Link className="inline-link" to="/activity">View complete activity history</Link></p>
    </section>
  </div>
}

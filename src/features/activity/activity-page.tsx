import { useState } from 'react'
import { Link } from 'react-router'
import type { Operations } from '@/operations/model'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EventRow } from './event-row'
import { recentEvents, utcDailyEvents } from './event-history'

export function ActivityPage({ state }: { state: Operations }) {
  const [reportDate] = useState(() => new Date())
  const daily = utcDailyEvents(state.events, reportDate)
  return <>
    <div className="page-heading">
      <div>
        <h1>Activity</h1>
        <p>Browser-local operational events, newest operation first.</p>
      </div>
      <Link className="action-link" to="/otr/new">New incident</Link>
    </div>
    <p className="summary-context">Events are retained in this browser until an explicit demo reset. Legacy starter records have no invented past events. Displayed times use your browser timezone; daily counts use UTC calendar days.</p>
    <section className="panel" aria-labelledby="daily-events-title">
      <div className="panel-header">
        <h2 id="daily-events-title">Local events · Last 7 UTC days</h2>
      </div>
      <p className="sample-context">UTC dates {daily[0].day}–{daily[6].day}, through the day this page was opened. Counts are actions recorded on each date, not historical job totals. Older events remain in the timeline.</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">UTC date</TableHead>
            <TableHead scope="col">Recorded actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{daily.map(day => <TableRow key={day.day}>
            <TableCell>
              <time dateTime={day.day}>{day.day}</time>
            </TableCell>
            <TableCell>{day.count}</TableCell>
          </TableRow>)}</TableBody>
      </Table>
    </section>
    <section className="panel" aria-labelledby="event-history-title">
      <div className="panel-header">
        <h2 id="event-history-title">Operational timeline</h2>
      </div>
      {state.events.length ? <ul className="records event-timeline">{recentEvents(state.events).map(event => <EventRow key={event.id} event={event} state={state} />)}</ul> : <p className="empty">No local events recorded yet. <Link className="inline-link" to="/otr/new">Create an incident</Link> to start a traceable history.</p>}
    </section>
  </>
}

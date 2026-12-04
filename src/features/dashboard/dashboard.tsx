import { useId, useRef, useState, type ReactNode } from 'react'
import { Activity as ActivityIcon, ArrowRight, Boxes, ChevronDown, ChevronRight, Clock, FileText, Info, TramFront, Truck, Wrench } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { StatusBadge } from '@/components/status-badge'
import { Select as SelectRoot, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apps } from '@/app/catalog'
import { railSamples, sampleKpiHistory, sampleSummary } from '@/data/demo'
import type { OperationEvent, Operations } from '@/operations/model'
import { WorkloadChart } from './workload-chart'
import { FleetStatusChart } from './fleet-status-chart'
import { DashboardWidget } from './dashboard-widget'
import { KpiSparkline } from './kpi-sparkline'
import { eventPath, operationalPriorities, recentEvents, utcDailyEvents } from './operational-history'

const incoming = [
  { unit: 'TR-204', source: 'OTR', expected: '10:30 AM', path: '/otr', delayed: false },
  { unit: 'RF-118', source: 'Rail', expected: '11:45 AM', path: '/rail', delayed: false },
  { unit: 'TR-307', source: 'OTR', expected: '1:00 PM', path: '/otr', delayed: false },
  { unit: 'RF-225', source: 'Rail', expected: '2:30 PM', path: '/rail', delayed: true },
  { unit: 'TR-411', source: 'OTR', expected: '4:15 PM', path: '/otr', delayed: false },
]
function WidgetPanel({ title, badge, className, children, collapsible = true }: { title: string; badge?: string; className: string; children: ReactNode; collapsible?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return <section className={className} aria-label={title}>
    {collapsible && <h2 className="tablet-widget-heading"><button aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}><span>{title}</span>{badge && <small className={title === 'Priority Center' || title === 'Application Connections' ? 'alert-summary' : ''}><span className="widget-badge-full">{badge}</span><span className="widget-badge-phone" aria-label={badge}>{badge.match(/\d+/)?.[0] ?? badge}</span></small>}<ChevronRight aria-hidden="true" /></button></h2>}
    <div id={id} className={`widget-body ${collapsible ? 'tablet-collapsible' : ''} ${expanded ? 'is-expanded' : ''}`}>{children}</div>
  </section>
}

function WidgetHeader({ title }: { title: string }) {
  return <div className="widget-header"><h2>{title}</h2><Popover.Root><Popover.Trigger className="widget-menu" aria-label={`About ${title}`}><Info aria-hidden="true" /></Popover.Trigger><Popover.Portal><Popover.Content className="floating-panel" align="end" sideOffset={5}><p>Fictional sample data · Local prototype</p><Link className="inline-link" to="/settings">Workspace details</Link></Popover.Content></Popover.Portal></Popover.Root></div>
}
function Select({ label, children, value, defaultValue, onChange, icon }: { label: string; children: ReactNode; value?: string; defaultValue?: string; onChange?: (value: string) => void; icon?: ReactNode }) {
  return <SelectRoot value={value} defaultValue={defaultValue} onValueChange={onChange}><SelectTrigger className="dashboard-select" aria-label={label}>{icon ? <span className="date-select-label">{icon}<SelectValue /></span> : <SelectValue />}</SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{children}</SelectGroup></SelectContent></SelectRoot>
}
export function Applications({ state, standalone = true }: { state: Operations; standalone?: boolean }) {
  const active = state.incidents.filter(({ status }) => status !== 'Resolved')
  const unfinishedOrders = state.workOrders.filter(order => order.status !== 'Completed').length
  const appStatus = {
    '/shop': { text: `${sampleSummary.shopJobs + unfinishedOrders} sample + unfinished local jobs`, tone: 'ready' },
    '/rail': { text: `${railSamples.length} sample alerts`, tone: 'attention' },
    '/otr': { text: `${sampleSummary.openCalls + active.length} sample + local calls`, tone: 'ready' },
    '/ai': { text: 'Simulated assistant', tone: 'sample' },
  }
  return <>
    {standalone && <div className="page-heading"><div><h1>Applications</h1><p>Your operations, connected in one workspace. Counts include fictional sample jobs.</p></div></div>}
    <section aria-label="Apex Applications" className="applications-panel panel">
      <div className="applications-heading"><h2>Apex Applications</h2></div><p className="sample-context">Local OTR/Shop records + fixed sample totals · Rail and AI are simulations.</p>
      <div className="apps">{apps.map(({ name, path, icon: Icon }) => <Card key={path} className={`app-card ${path === '/ai' ? 'app-disconnected' : ''}`}><Link to={path} aria-label={`Open ${name}`}><div className="app-card-heading"><Icon className="app-icon" strokeWidth={1.35} aria-hidden="true" /><div><h3><span className="full-label">{name}</span><span className="compact-label">{name.replace('Apex ', '')}</span></h3><span className="app-status"><i className={appStatus[path].tone} aria-hidden="true" /><span className="full-label">{appStatus[path].text}</span><span className="compact-label">{path === '/shop' ? `${sampleSummary.shopJobs + unfinishedOrders} jobs` : path === '/rail' ? `${railSamples.length} alert${railSamples.length === 1 ? '' : 's'}` : path === '/otr' ? `${sampleSummary.openCalls + active.length} calls` : 'Simulation'}</span></span></div><ChevronRight className="app-chevron" aria-hidden="true" /></div><span className="open-app"><span className="desktop-app-action">{path === '/ai' ? 'Open sample' : 'Open app'}</span><span className="compact-app-action">Open</span><ArrowRight className="desktop-app-action" aria-hidden="true" /><ArrowRight className="compact-app-action" aria-hidden="true" /></span></Link></Card>)}</div>
    </section>
  </>
}

export function Dashboard({ state }: { state: Operations }) {
  const [priority, setPriority] = useState('All priorities')
  const [source, setSource] = useState('All types')
  const [sort, setSort] = useState('Priority')
  const [showAllPriorities, setShowAllPriorities] = useState(false)
  const priorityListId = useId()
  const [connectionTest, setConnectionTest] = useState('')
  const active = state.incidents.filter(({ status }) => status !== 'Resolved')
  const urgent = active.filter(({ priority }) => priority === 'Urgent')
  const rows = [
    ...operationalPriorities(state).map(item => ({ ...item, icon: item.type === 'Shop' ? FileText : Truck })),
    { key: 'sample-rail', title: 'Rail hold', detail: 'Sample · Awaiting confirmation', tone: 'medium', badge: 'Sample', path: '/rail', icon: TramFront, type: 'Rail' },
  ].filter(row => (priority === 'All priorities' || (priority === 'Urgent' ? row.tone === 'high' : row.tone !== 'high')) && (source === 'All types' || row.type === source))
  if (sort === 'Title') rows.sort((a, b) => a.title.localeCompare(b.title) || a.key.localeCompare(b.key))
  else rows.sort((a, b) => Number(a.key === 'sample-rail') - Number(b.key === 'sample-rail') || ({ high: 0, medium: 1, low: 2 }[a.tone as 'high' | 'medium' | 'low'] - { high: 0, medium: 1, low: 2 }[b.tone as 'high' | 'medium' | 'low']))
  const visiblePriorities = showAllPriorities ? rows : rows.slice(0, 3)
  const recent = recentEvents(state.events, 4)
  return <div className="desktop-dashboard">
    <header className="dashboard-hero">
      <h1><span className="dashboard-greeting">Good morning, Nick</span><span className="dashboard-compact-heading"><span className="desktop-heading">Apex Command Centre</span><span className="phone-heading">Command Centre</span></span></h1>
      <div className="dashboard-heading-meta">
        <p><Popover.Root><Popover.Trigger className="dashboard-name">Operations Dashboard <ChevronDown /></Popover.Trigger><Popover.Portal><Popover.Content className="floating-panel dashboard-name-panel" align="start"><Link className="inline-link" to="/applications">Explore Apex applications</Link></Popover.Content></Popover.Portal></Popover.Root></p>
      </div>
      <p className="summary-context">Totals combine fixed samples and browser-local records; editable queues show local records only. Charts show sample history.</p>
    </header>
    <section className="kpi-grid" aria-label="Operations summary including sample jobs">{[
      { label: 'Work Orders', shortLabel: 'WO', value: sampleSummary.workOrders + state.workOrders.length, history: sampleKpiHistory.workOrders, icon: Wrench, path: '/shop', bad: false },
      { label: 'Open Calls', shortLabel: 'Calls', value: sampleSummary.openCalls + active.length, history: sampleKpiHistory.openCalls, icon: Truck, path: '/otr?filter=active', bad: false },
      { label: 'Attention Items', shortLabel: 'Attention', value: sampleSummary.overdue + urgent.length, history: sampleKpiHistory.overdue, icon: Clock, path: '/otr?filter=urgent', bad: true },
      { label: 'Units In Service', shortLabel: 'In Service', value: sampleSummary.unitsInService, history: sampleKpiHistory.unitsInService, icon: Boxes, path: '/incoming', bad: false },
    ].map(({ label, shortLabel, value, history, icon: Icon, path, bad }) => <Link className="kpi-card" to={path} key={label}><Icon aria-hidden="true" /><div><h2><span className="full-label">{label}</span><span className="compact-label">{shortLabel}</span></h2><strong>{value}</strong><KpiSparkline label={label} history={history} value={value} negative={bad} /></div></Link>)}</section>
    <Applications state={state} standalone={false} />
    <div className="dashboard-widgets" data-count="6">
      <DashboardWidget><WidgetPanel className="panel priority-widget" title="Priority Center" badge={`URGENT (${urgent.length})`}><WidgetHeader title="Priority Center" /><p className="sample-context">Local priorities. Rail items are samples.</p><div className="widget-filters"><Select label="Priority item type" value={source} onChange={value => { setSource(value); setShowAllPriorities(false) }}><SelectItem value="All types">All types</SelectItem><SelectItem value="Shop">Shop</SelectItem><SelectItem value="Rail">Rail</SelectItem><SelectItem value="OTR">OTR</SelectItem></Select><Select label="Priority item urgency" value={priority} onChange={value => { setPriority(value); setShowAllPriorities(false) }}><SelectItem value="All priorities">All priorities</SelectItem><SelectItem value="Urgent">Urgent</SelectItem><SelectItem value="Standard">Standard</SelectItem></Select><Select label="Priority sort" value={sort} onChange={value => { setSort(value); setShowAllPriorities(false) }}><SelectItem value="Priority">Sort: Priority</SelectItem><SelectItem value="Title">Sort: Title</SelectItem></Select></div><ul className="priority-rows" id={priorityListId}>{visiblePriorities.map(({ key, title, detail, badge, path, type, icon: Icon }) => <li key={key}><Link className="priority-row-link" to={path} aria-label={`Open ${type === 'Shop' ? 'Shop work order' : type === 'Rail' ? 'Rail sample' : 'OTR incident'}: ${title}, ${badge}`}><Icon className="priority-row-icon" aria-hidden="true" /><div className="record-copy"><strong>{title}</strong><span>{detail}</span></div><StatusBadge status={badge} /><ChevronRight className="priority-row-arrow" aria-hidden="true" /></Link></li>)}</ul>{rows.length > 3 && <div className="priority-list-footer"><span>{visiblePriorities.length} of {rows.length} items</span><button className="priority-list-toggle" aria-expanded={showAllPriorities} aria-controls={priorityListId} onClick={() => setShowAllPriorities(value => !value)}>{showAllPriorities ? 'Show fewer' : `Show ${rows.length - 3} more`}</button></div>}{!rows.length && <p className="empty">No matching priority items.</p>}</WidgetPanel></DashboardWidget>
      <DashboardWidget><IncomingUnits /></DashboardWidget>
      <DashboardWidget><WidgetPanel className="panel activity-widget" title="Recent Activity" badge={recent.length ? `${recent.length} local` : 'No local events'}><WidgetHeader title="Recent Activity" /><p className="sample-context">Latest local actions in operation order · <Link className="inline-link" to="/activity">View all activity</Link></p>{recent.length ? <ul className="recent-activity">{recent.map(event => <EventRow key={event.id} event={event} state={state} compact />)}</ul> : <div className="empty"><p>No local actions recorded yet. <Link className="inline-link" to="/otr/new">Create an incident</Link> to start the timeline.</p><p>Sample context: Rail telemetry and arrival schedules are fictional previews; they do not create local events.</p></div>}</WidgetPanel></DashboardWidget>
      <DashboardWidget><WidgetPanel className="panel workload-widget" title="Workload by Application"><WidgetHeader title="Workload by Application" /><p className="sample-context">Fixed sample week · Not local operational history.</p><WorkloadChart /></WidgetPanel></DashboardWidget>
      <DashboardWidget><WidgetPanel className="panel glance-widget" title="Operations at a Glance"><WidgetHeader title="Operations at a Glance" /><p className="sample-context">Fixed sample fleet · 420 units, including {sampleSummary.unitsInService} in service.</p><FleetStatusChart /></WidgetPanel></DashboardWidget>
      <DashboardWidget adaptConnections><WidgetPanel className="panel connections-widget" title="Application Connections" badge="Simulated"><WidgetHeader title="Application Connections" /><p className="sample-context">Simulated service states · No live connections.</p><ul>{apps.map(({ name, path, icon: Icon }) => <li key={path}><Icon /><Link to={path}>{name}</Link><span className={path === '/ai' ? 'connection-error' : ''}><i />{path === '/ai' ? 'Sample error' : 'Sample ready'}{path === '/ai' && <button onClick={() => setConnectionTest('Apex AI: no live connection. This is a local simulation.')}>Explain</button>}</span><button className="row-action" onClick={() => setConnectionTest(`${name}: ${path === '/ai' ? 'no live connection' : 'sample connection available'}. This is a local simulation.`)}>Simulate</button></li>)}</ul>{connectionTest && <p className="connection-result" role="status">{connectionTest}</p>}</WidgetPanel></DashboardWidget>
    </div>
  </div>
}

export function IncomingUnits({ standalone = false }: { standalone?: boolean }) {
  const [source, setSource] = useState('All sources')
  const [sort, setSort] = useState('eta')
  const units = incoming.filter(item => source === 'All sources' || item.source === source)
  if (sort === 'unit') units.sort((a, b) => a.unit.localeCompare(b.unit))
  return <>{standalone && <div className="page-heading"><div><h1>Incoming Units</h1><p>Fixed sample arrivals, separate from the {sampleSummary.unitsInService} sample units in service. Source links open queues, not arrival records.</p></div></div>}<WidgetPanel className={`panel incoming-widget ${standalone ? 'standalone-incoming' : ''}`} title="Incoming Units" badge={`${incoming.length} samples`} collapsible={!standalone}><WidgetHeader title="Incoming Units" /><p className="sample-context">Fixed sample arrivals · Unit links open source queues.</p><div className="widget-filters"><Select label="Incoming source" value={source} onChange={setSource}><SelectItem value="All sources">All sources</SelectItem><SelectItem value="OTR">OTR</SelectItem><SelectItem value="Rail">Rail</SelectItem></Select><Select label="Incoming sort" value={sort} onChange={setSort}><SelectItem value="eta">Sort: ETA (Earliest)</SelectItem><SelectItem value="unit">Sort: Unit</SelectItem></Select></div><Table><TableHeader><TableRow><TableHead>Unit</TableHead><TableHead>Source</TableHead><TableHead>ETA</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{units.map(item => <TableRow className={item.delayed ? 'delayed-row' : ''} key={item.unit}><TableCell><Link to={item.path}>{item.unit}</Link></TableCell><TableCell>{item.source}</TableCell><TableCell>{item.expected}</TableCell><TableCell><StatusBadge status={item.delayed ? 'Delayed' : 'Expected'} /></TableCell></TableRow>)}</TableBody></Table><Link className="incoming-more" to="/incoming">View all incoming units <ArrowRight /></Link></WidgetPanel></>
}
function EventRow({ event, state, compact = false }: { event: OperationEvent; state: Operations; compact?: boolean }) {
  const path = eventPath(event, state)
  const description = <><strong>{event.description}</strong><span><time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time> · Local action</span></>
  return <li><ActivityIcon aria-hidden="true" />{path ? <Link to={path}>{description}</Link> : <div>{description}<span>Source record unavailable</span></div>}{compact && path && <ChevronRight aria-hidden="true" />}</li>
}

export function Activity({ state }: { state: Operations }) {
  const [reportDate] = useState(() => new Date())
  const daily = utcDailyEvents(state.events, reportDate)
  return <>
    <div className="page-heading"><div><h1>Activity</h1><p>Browser-local operational events, newest operation first.</p></div><Link className="action-link" to="/otr/new">New incident</Link></div>
    <p className="summary-context">Events are retained in this browser until an explicit demo reset. Legacy starter records have no invented past events. Displayed times use your browser timezone; daily counts use UTC calendar days.</p>
    <section className="panel" aria-labelledby="daily-events-title">
      <div className="panel-header"><h2 id="daily-events-title">Local events · Last 7 UTC days</h2></div>
      <p className="sample-context">UTC dates {daily[0].day}–{daily[6].day}, through the day this page was opened. Counts are actions recorded on each date, not historical job totals. Older events remain in the timeline.</p>
      <Table><TableHeader><TableRow><TableHead scope="col">UTC date</TableHead><TableHead scope="col">Recorded actions</TableHead></TableRow></TableHeader><TableBody>{daily.map(day => <TableRow key={day.day}><TableCell><time dateTime={day.day}>{day.day}</time></TableCell><TableCell>{day.count}</TableCell></TableRow>)}</TableBody></Table>
    </section>
    <section className="panel" aria-labelledby="event-history-title">
      <div className="panel-header"><h2 id="event-history-title">Operational timeline</h2></div>
      {state.events.length ? <ul className="records event-timeline">{recentEvents(state.events).map(event => <EventRow key={event.id} event={event} state={state} />)}</ul> : <p className="empty">No local events recorded yet. <Link className="inline-link" to="/otr/new">Create an incident</Link> to start a traceable history.</p>}
    </section>
  </>
}

export function Settings({ reset, canEdit }: { reset: () => boolean; canEdit: boolean }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const [result, setResult] = useState('')
  const resetTrigger = useRef<HTMLButtonElement>(null)
  return <><div className="page-heading"><div><h1>Settings</h1><p>Workspace information</p></div></div><section className="panel incident-form"><h2>Assessment workspace</h2><p>Nick · Fictional owner profile</p><p>This prototype stores fictional incident, work-order and activity records in this browser. There are no live connections or account permissions.</p><p>One tab holds the editing session. Other tabs are read-only; close the editing tab and reload another to take over. Browsers without Web Locks are read-only.</p><p>Overview shows all six dashboard panels. On tablets and phones, expand a panel to view its controls and sample data.</p><h3>Reset demo data</h3><p>Replace only this prototype’s local records and recorded activity with starter data. Other browser data is untouched. This discards your local changes.</p><button ref={resetTrigger} className="action-link" disabled={!canEdit} onClick={() => { setConfirmReset(true); setResult('') }}>Reset to starter records</button>{confirmReset && <div className="reset-confirmation"><p>Discard all local incidents, edits, handoffs and activity in this demo?</p><div className="form-actions"><button className="action-link" onClick={() => { if (reset()) { setResult('Starter records restored in this tab. Reload keeps them if saving succeeded.'); setConfirmReset(false); resetTrigger.current?.focus() } else setResult('Reset was not applied. Check the editing-session warning.') }}>Confirm reset</button><button className="action-link" onClick={() => { setConfirmReset(false); resetTrigger.current?.focus() }}>Cancel reset</button></div></div>}<p role="status">{result}</p><Link className="inline-link" to="/">Back to Overview</Link></section></>
}

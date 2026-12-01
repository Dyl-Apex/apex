import { useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ArrowRight, Boxes, CalendarDays, Check, ChevronDown, ChevronRight, CircleCheck, Clock, FileText, GripVertical, Grid2X2, MoreHorizontal, MoreVertical, Settings2, SlidersHorizontal, TramFront, Truck, Wrench } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select as SelectRoot, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apps } from '@/app/catalog'
import { railSamples, sampleSummary } from '@/data/demo'
import type { Operations } from '@/operations/model'

const incoming = [
  { unit: 'TR-204', source: 'OTR', expected: '10:30 AM', path: '/otr', delayed: false },
  { unit: 'RF-118', source: 'Rail', expected: '11:45 AM', path: '/rail', delayed: false },
  { unit: 'TR-307', source: 'OTR', expected: '1:00 PM', path: '/otr', delayed: false },
  { unit: 'RF-225', source: 'Rail', expected: '2:30 PM', path: '/rail', delayed: true },
  { unit: 'TR-411', source: 'OTR', expected: '4:15 PM', path: '/otr', delayed: false },
]
const initialWidgets = { priority: true, incoming: true, activity: true, workload: true, glance: true, connections: true }
type Widget = keyof typeof initialWidgets
const widgetNames: Record<Widget, string> = { priority: 'Priority Center', incoming: 'Incoming Units', activity: 'Recent Activity', workload: 'Workload by Application', glance: 'Operations at a Glance', connections: 'Application Connections' }

const compactQuery = '(max-width: 1100px)'
function subscribeCompact(callback: () => void) {
  const media = window.matchMedia(compactQuery)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function WidgetPanel({ title, badge, className, children, collapsible = true }: { title: string; badge?: string; className: string; children: ReactNode; collapsible?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return <section className={className} aria-label={title}>
    {collapsible && <h2 className="tablet-widget-heading"><button aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}><GripVertical aria-hidden="true" /><span>{title}</span>{badge && <small className={title === 'Priority Center' || title === 'Application Connections' ? 'alert-summary' : ''}><span className="widget-badge-full">{badge}</span><span className="widget-badge-phone" aria-label={badge}>{badge.match(/\d+/)?.[0] ?? badge}</span></small>}<ChevronRight aria-hidden="true" /></button></h2>}
    <div id={id} className={`widget-body ${collapsible ? 'tablet-collapsible' : ''} ${expanded ? 'is-expanded' : ''}`}>{children}</div>
  </section>
}

function WidgetHeader({ title, icon, onHide }: { title: string; icon?: ReactNode; onHide?: () => void }) {
  return <div className="widget-header"><h2>{icon ?? <GripVertical aria-hidden="true" />}{title}</h2><Popover.Root><Popover.Trigger className="widget-menu" aria-label={`${title} options`}><Settings2 /><MoreHorizontal /></Popover.Trigger><Popover.Portal><Popover.Content className="floating-panel" align="end" sideOffset={5}><p>Fictional sample data · Local prototype</p>{onHide ? <button className="row-action" onClick={onHide}>Hide widget</button> : <Link className="inline-link" to="/settings">Workspace details</Link>}</Popover.Content></Popover.Portal></Popover.Root></div>
}
function Select({ label, children, value, defaultValue, onChange, icon }: { label: string; children: ReactNode; value?: string; defaultValue?: string; onChange?: (value: string) => void; icon?: ReactNode }) {
  return <SelectRoot value={value} defaultValue={defaultValue} onValueChange={onChange}><SelectTrigger className="dashboard-select" aria-label={label}>{icon ? <span className="date-select-label">{icon}<SelectValue /></span> : <SelectValue />}</SelectTrigger><SelectContent position="popper" align="start"><SelectGroup>{children}</SelectGroup></SelectContent></SelectRoot>
}
export function Applications({ state, standalone = true }: { state: Operations; standalone?: boolean }) {
  const active = state.incidents.filter(({ status }) => status !== 'Resolved')
  const appStatus = {
    '/shop': { text: `${sampleSummary.shopJobs + state.workOrders.length} active jobs`, tone: 'ready' },
    '/rail': { text: `${railSamples.length} need attention`, tone: 'attention' },
    '/otr': { text: `${sampleSummary.openCalls + active.length} open calls`, tone: 'ready' },
    '/ai': { text: 'Not connected', tone: 'sample' },
  }
  return <>
    {standalone && <div className="page-heading"><div><h1>Applications</h1><p>Your operations, connected in one workspace. Counts include fictional sample jobs.</p></div></div>}
    <section aria-label="Apex Applications" className="applications-panel panel">
      <div className="applications-heading"><Grid2X2 aria-hidden="true" /><h2>Apex Applications</h2></div>
      <div className="apps">{apps.map(({ name, path, icon: Icon }) => <Card key={path} className={`app-card ${path === '/ai' ? 'app-disconnected' : ''}`}><Link to={path} aria-label={`Open ${name}`}><div className="app-card-heading"><Icon className="app-icon" strokeWidth={1.35} aria-hidden="true" /><div><h3><span className="full-label">{name}</span><span className="compact-label">{name.replace('Apex ', '')}</span></h3><span className="app-status"><i className={appStatus[path].tone} aria-hidden="true" /><span className="full-label">{appStatus[path].text}</span><span className="compact-label">{path === '/shop' ? `${sampleSummary.shopJobs + state.workOrders.length} jobs` : path === '/rail' ? `${railSamples.length} alert${railSamples.length === 1 ? '' : 's'}` : path === '/otr' ? `${sampleSummary.openCalls + active.length} calls` : 'Offline'}</span></span></div><ChevronRight className="app-chevron" aria-hidden="true" /></div><span className="open-app">Open<MoreVertical aria-hidden="true" /></span></Link></Card>)}</div>
    </section>
  </>
}

export function Dashboard({ state }: { state: Operations }) {
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia(compactQuery).matches, () => false)
  const [overrides, setVisible] = useState<Partial<typeof initialWidgets>>({})
  const visible = { ...initialWidgets, workload: !compact, glance: !compact, ...overrides }
  const [priority, setPriority] = useState('All priorities')
  const [source, setSource] = useState('All types')
  const [sort, setSort] = useState('Priority')
  const [connectionTest, setConnectionTest] = useState('')
  const active = state.incidents.filter(({ status }) => status !== 'Resolved')
  const urgent = active.filter(({ priority }) => priority === 'Urgent')
  const pending = active.find(incident => !state.workOrders.some(order => order.incidentId === incident.id))
  const rows = [
    { title: 'Review completed work', detail: `${3 + state.workOrders.length} work orders ready to invoice`, tone: 'high', badge: 'HIGH', action: 'Review', path: '/shop', icon: FileText, type: 'Shop' },
    { title: 'Dispatch OTR follow-ups', detail: `${urgent.length + 1} ETAs overdue`, tone: 'high', badge: 'OVERDUE', action: 'Dispatch', path: '/otr?filter=urgent', icon: Truck, type: 'OTR' },
    { title: 'Rail hold – confirmation', detail: 'Repair complete · Confirmation pending', tone: 'medium', badge: 'MEDIUM', action: 'Open', path: '/rail', icon: TramFront, type: 'Rail' },
    { title: 'Incoming unit request', detail: 'OTR referral awaiting shop review', tone: 'low', badge: 'LOW', action: 'Review', path: pending ? `/otr/${pending.id}` : '/otr', icon: Truck, type: 'OTR' },
  ].filter(row => (priority === 'All priorities' || (priority === 'Urgent' ? row.tone === 'high' : row.tone !== 'high')) && (source === 'All types' || row.type === source))
  if (sort === 'Title') rows.sort((a, b) => a.title.localeCompare(b.title))
  const hide = (key: Widget) => () => setVisible(current => ({ ...current, [key]: false }))
  const customize = <Popover.Root><Popover.Trigger asChild><Button className="customize-button" aria-label="Customize Dashboard"><SlidersHorizontal /><span>Customize Dashboard</span></Button></Popover.Trigger><Popover.Portal><Popover.Content className="floating-panel customize-panel" align="end" sideOffset={10}><h2>Customize dashboard</h2><p>Choose the widgets shown for this visit. Fictional sample data stored in this browser.</p>{(Object.keys(visible) as Widget[]).map(key => <label key={key}><input type="checkbox" checked={visible[key]} onChange={event => setVisible(current => ({ ...current, [key]: event.target.checked }))} />{widgetNames[key]}</label>)}</Popover.Content></Popover.Portal></Popover.Root>
  return <div className="desktop-dashboard">
    <header className="dashboard-hero"><h1><span className="desktop-heading">Apex Command Centre</span><span className="phone-heading">Command Centre</span></h1><p><span className="dashboard-greeting">Good morning, Nick <span>&middot;</span></span> <Popover.Root><Popover.Trigger className="dashboard-name">Operations Dashboard <ChevronDown /></Popover.Trigger><Popover.Portal><Popover.Content className="floating-panel" align="start"><Link className="inline-link" to="/applications">Explore Apex applications</Link></Popover.Content></Popover.Portal></Popover.Root></p></header>
    <div className="dashboard-filters"><Select label="Reporting period" defaultValue="Last 7 days" icon={<CalendarDays aria-hidden="true" />}><SelectItem value="Last 7 days">Last 7 days</SelectItem></Select><Select label="Units" defaultValue="All units"><SelectItem value="All units">All units</SelectItem></Select><Select label="Locations" defaultValue="All locations"><SelectItem value="All locations">All locations</SelectItem></Select><Select label="Priority" value={priority} onChange={setPriority}><SelectItem value="All priorities">All priorities</SelectItem><SelectItem value="Urgent">Urgent</SelectItem><SelectItem value="Standard">Standard</SelectItem></Select>{customize}</div>
    <section className="kpi-grid" aria-label="Operations summary including sample jobs">{[
      { label: 'Active Work Orders', shortLabel: 'WO', value: sampleSummary.workOrders + state.workOrders.length, trend: '+12%', icon: Wrench, path: '/shop', bad: false },
      { label: 'Open Calls', shortLabel: 'Calls', value: sampleSummary.openCalls + active.length, trend: '−25%', icon: Truck, path: '/otr', bad: false },
      { label: 'Overdue Items', shortLabel: 'Overdue', value: sampleSummary.overdue + urgent.length, trend: '+50%', icon: Clock, path: '/otr?filter=urgent', bad: true },
      { label: 'Units In Service', shortLabel: 'In Service', value: sampleSummary.unitsInService, trend: '+3%', icon: Boxes, path: '/incoming', bad: false },
    ].map(({ label, shortLabel, value, trend, icon: Icon, path, bad }) => <Link className="kpi-card" to={path} key={label}><Icon aria-hidden="true" /><div><h2><span className="full-label">{label}</span><span className="compact-label">{shortLabel}</span></h2><strong>{value}</strong><span className={`trend ${bad ? 'negative' : ''}`}>⌃ {trend}</span></div></Link>)}</section>
    <Applications state={state} standalone={false} />
    <div className="dashboard-widgets">
      {(visible.priority || visible.workload) && <div className="widget-column">
      {visible.priority && <WidgetPanel className="panel priority-widget" title="Priority Center" badge={`HIGH (${rows.filter(row => row.tone === 'high').length})`}><WidgetHeader title="Priority Center" onHide={hide('priority')} /><div className="widget-filters"><Select label="Priority item type" value={source} onChange={setSource}><SelectItem value="All types">All types</SelectItem><SelectItem value="Shop">Shop</SelectItem><SelectItem value="Rail">Rail</SelectItem><SelectItem value="OTR">OTR</SelectItem></Select><Select label="Priority item urgency" value={priority} onChange={setPriority}><SelectItem value="All priorities">All priorities</SelectItem><SelectItem value="Urgent">Urgent</SelectItem><SelectItem value="Standard">Standard</SelectItem></Select><Select label="Priority sort" value={sort} onChange={setSort}><SelectItem value="Priority">Sort: Priority</SelectItem><SelectItem value="Title">Sort: Title</SelectItem></Select></div><ul className="priority-rows">{rows.map(({ title, detail, tone, badge, action, path, icon: Icon }) => <li key={title}><span className="record-icon"><Icon aria-hidden="true" /></span><div className="record-copy"><strong>{title}</strong><span>{detail}</span></div><span className={`priority ${tone}`}>{badge}</span><Link className="row-action" to={path}>{action}</Link></li>)}</ul>{!rows.length && <p className="empty">No matching priority items.</p>}</WidgetPanel>}
      {visible.workload && <WidgetPanel className="panel workload-widget" title="Workload by Application"><WidgetHeader title="Workload by Application" onHide={hide('workload')} /><div className="workload-chart" role="img" aria-label="Sample workload Monday to Sunday: Shop 38%, Rail 24%, OTR 28%, Other 10%"><div className="chart-scale"><span>200</span><span>150</span><span>100</span><span>50</span><span>0</span></div><div className="chart-bars">{[72, 91, 111, 89, 76, 119, 103].map((height, index) => <div className="bar-day" key={index}><div className="bar-track"><div className="stacked-bar" style={{ height: `${height / 1.3}%` }}><i /><i /><i /><i /></div></div><span>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index]}</span></div>)}</div><ul className="chart-legend"><li><i />Shop (38%)</li><li><i />Rail (24%)</li><li><i />OTR (28%)</li><li><i />Other (10%)</li></ul></div></WidgetPanel>}
      </div>}
      {(visible.incoming || visible.glance) && <div className="widget-column">
      {visible.incoming && <IncomingUnits onHide={hide('incoming')} />}
      {visible.glance && <WidgetPanel className="panel glance-widget" title="Operations at a Glance"><WidgetHeader title="Operations at a Glance" onHide={hide('glance')} /><div className="glance-chart"><div className="donut" role="img" aria-label="Sample fleet: 348 in service, 48 in repair, 16 out of service, 8 unknown"><div><strong>348</strong><span>Units</span></div></div><ul><li><i /><span>In Service</span><b>348 (83%)</b></li><li><i /><span>In Repair</span><b>48 (11%)</b></li><li><i /><span>Out of Service</span><b>16 (4%)</b></li><li><i /><span>Unknown</span><b>8 (2%)</b></li></ul></div></WidgetPanel>}
      </div>}
      {(visible.activity || visible.connections) && <div className="widget-column">
      {visible.activity && <WidgetPanel className="panel activity-widget" title="Recent Activity" badge="4 new"><WidgetHeader title="Recent Activity" onHide={hide('activity')} /><div className="widget-filters"><span>All sources</span><span>Sort: Newest <ChevronDown /></span></div><ul className="recent-activity"><li><CircleCheck className="completed" /><Link to="/shop"><strong>Work order WO-88421 completed</strong><span>2 min ago · Apex Shop</span></Link><ChevronRight /></li><li><Truck /><Link to="/otr"><strong>OTR call #C-5527 updated</strong><span>8 min ago · Apex OTR</span></Link><ChevronRight /></li><li><TramFront /><Link to="/rail"><strong>Rail unit RF-118 arrived</strong><span>15 min ago · Apex Rail</span></Link><ChevronRight /></li><li><Settings2 /><span><strong>Dashboard customized</strong><span>22 min ago · System</span></span><Check /></li></ul></WidgetPanel>}
      {visible.connections && <WidgetPanel className="panel connections-widget" title="Application Connections" badge="1 error"><WidgetHeader title="Application Connections" onHide={hide('connections')} /><ul>{apps.map(({ name, path, icon: Icon }) => <li key={path}><Icon /><Link to={path}>{name}</Link><span className={path === '/ai' ? 'connection-error' : ''}><i />{path === '/ai' ? 'Error' : 'Connected'}{path === '/ai' && <button onClick={() => setConnectionTest('Apex AI: no live connection. This is a local simulation.')}>· Retry</button>}</span><button className="row-action" onClick={() => setConnectionTest(`${name}: ${path === '/ai' ? 'no live connection' : 'sample connection available'}. This is a local simulation.`)}>Test</button></li>)}</ul>{connectionTest && <p className="connection-result" role="status">{connectionTest}</p>}</WidgetPanel>}
      </div>}
    </div>
  </div>
}

export function IncomingUnits({ standalone = false, onHide }: { standalone?: boolean; onHide?: () => void }) {
  const [source, setSource] = useState('All sources')
  const [sort, setSort] = useState('eta')
  const units = incoming.filter(item => source === 'All sources' || item.source === source)
  if (sort === 'unit') units.sort((a, b) => a.unit.localeCompare(b.unit))
  return <>{standalone && <div className="page-heading"><div><h1>Incoming Units</h1><p>Simulated arrival schedule. Open a source queue to review its operations.</p></div></div>}<WidgetPanel className={`panel incoming-widget ${standalone ? 'standalone-incoming' : ''}`} title="Incoming Units" badge={`${incoming.length} units`} collapsible={!standalone}><WidgetHeader title="Incoming Units" onHide={onHide} /><div className="widget-filters"><Select label="Incoming source" value={source} onChange={setSource}><SelectItem value="All sources">All sources</SelectItem><SelectItem value="OTR">OTR</SelectItem><SelectItem value="Rail">Rail</SelectItem></Select><Select label="Incoming sort" value={sort} onChange={setSort}><SelectItem value="eta">Sort: ETA (Earliest)</SelectItem><SelectItem value="unit">Sort: Unit</SelectItem></Select></div><Table><TableHeader><TableRow><TableHead>Unit</TableHead><TableHead>Source</TableHead><TableHead>ETA</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{units.map(item => <TableRow className={item.delayed ? 'delayed-row' : ''} key={item.unit}><TableCell><Link to={item.path}>{item.unit}</Link></TableCell><TableCell>{item.source}</TableCell><TableCell>{item.expected}</TableCell><TableCell><span className={`arrival-status ${item.delayed ? 'delayed' : ''}`}><i />{item.delayed ? 'Delayed' : 'Expected'}</span></TableCell></TableRow>)}</TableBody></Table><Link className="incoming-more" to="/incoming">View all incoming units <ArrowRight /></Link></WidgetPanel></>
}
export function Activity({ state }: { state: Operations }) {
  return <><div className="page-heading"><div><h1>Activity</h1><p>Current roadside records and linked Shop handoffs.</p></div><Link className="action-link" to="/otr/new">New incident</Link></div><section className="panel"><div className="panel-header"><h2>Roadside activity</h2></div><ul className="records">{state.incidents.map((incident) => <li key={incident.id}><Link to={`/otr/${incident.id}`}><strong>{incident.unit}</strong><span>{incident.location}</span></Link><span>{incident.status}</span></li>)}</ul>{!state.incidents.length && <p className="empty">No incidents yet.</p>}</section><section className="panel"><div className="panel-header"><h2>Shop handoffs</h2></div><ul className="records">{state.workOrders.map((order) => <li key={order.id}><Link to={`/shop#${order.id}`}><strong>{state.incidents.find((incident) => incident.id === order.incidentId)?.unit}</strong><span>{order.id}</span></Link><Link className="inline-link" to={`/otr/${order.incidentId}`}>Source incident</Link></li>)}</ul>{!state.workOrders.length && <p className="empty">No Shop handoffs yet.</p>}</section></>
}

export function Settings() {
  return <><div className="page-heading"><div><h1>Settings</h1><p>Workspace information</p></div></div><section className="panel incident-form"><h2>Assessment workspace</h2><p>Nick · Fictional owner profile</p><p>This prototype stores fictional incident and work-order records in this browser. There are no live connections or account permissions.</p><p>Use Customize dashboard on Overview to choose visible panels for your current visit.</p><Link className="inline-link" to="/">Back to Overview</Link></section></>
}

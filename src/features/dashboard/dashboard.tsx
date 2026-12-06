import { NewIncidentLink } from '@/features/otr/new-incident-link'
import { selectOperationsSummary } from '@/operations/selectors'
import { toast } from '@/components/ui/toast-manager'
import { Boxes, ChevronDown, Clock, Truck, Wrench } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router'
import { WidgetPanel, WidgetHeader } from '@/components/widget-panel'
import { apps } from '@/app/catalog'
import { sampleKpiHistory, sampleSummary } from '@/data/demo'
import type { Operations } from '@/operations/model'
import { ApplicationsPanel } from '@/features/applications/applications-panel'
import { IncomingUnits } from '@/features/incoming/incoming-units'
import { EventRow } from '@/features/activity/event-row'
import { recentEvents } from '@/features/activity/event-history'
import { WorkloadChart } from './workload-chart'
import { FleetStatusChart } from './fleet-status-chart'
import { DashboardWidget } from './dashboard-widget'
import { KpiSparkline } from './kpi-sparkline'
import { PriorityCenter } from './priority-center'
import type { PointerEvent } from 'react'

function clearKpiSpotlight(event: PointerEvent<HTMLAnchorElement>) {
  event.currentTarget.style.removeProperty('--kpi-spotlight-opacity')
}

function moveKpiSpotlight(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== 'mouse' || event.buttons !== 0 ||
    !window.matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) {
    clearKpiSpotlight(event)
    return
  }

  const bounds = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--kpi-spotlight-x', `${event.clientX - bounds.left}px`)
  event.currentTarget.style.setProperty('--kpi-spotlight-y', `${event.clientY - bounds.top}px`)
  event.currentTarget.style.setProperty('--kpi-spotlight-opacity', '1')
}

export function Dashboard({ state }: { state: Operations }) {
  const { activeIncidents: active, urgentIncidents: urgent } = selectOperationsSummary(state)
  const recent = recentEvents(state.events, 4)
  return <div className="desktop-dashboard">
    <header className="dashboard-hero">
      <h1>
        <span className="desktop-heading">Apex Command Centre</span>
        <span className="phone-heading">Command Centre</span>
      </h1>
      <div className="dashboard-heading-meta">
        <p>
          <Popover.Root>
            <Popover.Trigger className="dashboard-name">Operations Dashboard <ChevronDown />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content className="floating-panel dashboard-name-panel" align="start">
                <Link className="inline-link" to="/applications">Explore Apex applications</Link>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </p>
      </div>
      <p className="summary-context">Totals combine fixed samples and browser-local records; editable queues show local records only. Charts show sample history.</p>
    </header>
    <section className="kpi-grid" aria-label="Operations summary including sample jobs">{[
      { label: 'Work Orders', shortLabel: 'WO', value: sampleSummary.workOrders + state.workOrders.length, history: sampleKpiHistory.workOrders, icon: Wrench, path: '/shop', bad: false },
      { label: 'Open Calls', shortLabel: 'Calls', value: sampleSummary.openCalls + active.length, history: sampleKpiHistory.openCalls, icon: Truck, path: '/otr?filter=active', bad: false },
      { label: 'Attention Items', shortLabel: 'Attention', value: sampleSummary.overdue + urgent.length, history: sampleKpiHistory.overdue, icon: Clock, path: '/otr?filter=urgent', bad: true },
      { label: 'Units In Service', shortLabel: 'In Service', value: sampleSummary.unitsInService, history: sampleKpiHistory.unitsInService, icon: Boxes, path: '/incoming', bad: false },
    ].map(({ label, shortLabel, value, history, icon: Icon, path, bad }) => <Link className="kpi-card" to={path} key={label}
        onPointerMove={moveKpiSpotlight} onPointerLeave={clearKpiSpotlight} onPointerCancel={clearKpiSpotlight} onPointerDown={clearKpiSpotlight}>
        <Icon aria-hidden="true" />
        <div>
          <h2>
            <span className="full-label">{label}</span>
            <span className="compact-label">{shortLabel}</span>
          </h2>
          <strong>{value}</strong>
          <KpiSparkline label={label} history={history} value={value} negative={bad} />
        </div>
      </Link>)}</section>
    <ApplicationsPanel state={state} standalone={false} />
    <div className="dashboard-widgets" data-count="6">
      <DashboardWidget>
        <PriorityCenter state={state} />
      </DashboardWidget>
      <DashboardWidget>
        <IncomingUnits />
      </DashboardWidget>
      <DashboardWidget>
        <WidgetPanel className="panel activity-widget" title="Recent Activity" badge={recent.length ? `${recent.length} local` : 'No local events'}>
          <WidgetHeader title="Recent Activity" />
          <p className="sample-context">Latest local actions in operation order · <Link className="inline-link" to="/activity">View all activity</Link>
          </p>{recent.length ? <ul className="recent-activity">{recent.map(event => <EventRow key={event.id} event={event} state={state} compact />)}</ul> : <div className="empty">
            <p>No local actions recorded yet. <NewIncidentLink id="new-incident-overview-empty" className="inline-link">Create an incident</NewIncidentLink> to start the timeline.</p>
            <p>Sample context: Rail telemetry and arrival schedules are fictional previews; they do not create local events.</p>
          </div>}</WidgetPanel>
      </DashboardWidget>
      <DashboardWidget>
        <WidgetPanel className="panel workload-widget" title="Workload by Application">
          <WidgetHeader title="Workload by Application" />
          <p className="sample-context">Fixed sample week · Not local operational history.</p>
          <WorkloadChart />
        </WidgetPanel>
      </DashboardWidget>
      <DashboardWidget>
        <WidgetPanel className="panel glance-widget" title="Operations at a Glance">
          <WidgetHeader title="Operations at a Glance" />
          <p className="sample-context">Fixed sample fleet · 420 units, including {sampleSummary.unitsInService} in service.</p>
          <FleetStatusChart />
        </WidgetPanel>
      </DashboardWidget>
      <DashboardWidget adaptConnections>
        <WidgetPanel className="panel connections-widget" title="Application Connections">
          <WidgetHeader title="Application Connections" />
          <p className="sample-context">Simulated service states · No live connections.</p>
          <ul>{apps.map(({ name, path, icon: Icon }) => <li key={path}>
              <Icon />
              <Link to={path}>{name}</Link>
              <span className={path === '/ai' ? 'connection-error' : ''}>
                <i />{path === '/ai' ? 'Sample error' : 'Sample ready'}{path === '/ai' && <button onClick={() => toast.add({ title: 'Apex AI: no live connection.', description: 'This is a local simulation.', type: 'info' })}>Explain</button>}</span>
              <button className="row-action" onClick={() => toast.add({ title: `${name}: ${path === '/ai' ? 'no live connection' : 'sample connection available'}.`, description: 'This is a local simulation.', type: 'info' })}>Simulate</button>
            </li>)}</ul></WidgetPanel>
      </DashboardWidget>
    </div>
  </div>
}

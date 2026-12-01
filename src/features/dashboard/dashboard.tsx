import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { apps } from '@/app/catalog'
import { railSamples } from '@/data/demo'
import type { Operations } from '@/operations/model'

export function Applications({ state, standalone = true }: { state: Operations; standalone?: boolean }) {
  const openCalls = state.incidents.filter(item => item.status !== 'Resolved').length
  return <>{standalone && <div className="page-heading"><h1>Applications</h1></div>}<section className="apps" aria-label="Applications">{apps.map(({ name, path, icon: Icon, description }) => <Card className="app-card" key={path}><Link to={path} aria-label={`Open ${name}`}><div className="app-card-heading"><Icon aria-hidden="true" /><h3>{name}</h3></div><p>{description}</p><span className="open-app">Open</span></Link></Card>)}</section><p>Browser-local sample data: {state.workOrders.length} Shop work orders · {openCalls} active OTR incidents.</p></>
}
export function Dashboard({ state }: { state: Operations }) {
  return <><header className="dashboard-hero"><div><h1>Command Centre</h1><p>Good morning, Nick</p></div></header><Applications state={state} standalone={false} /><section className="panel"><div className="panel-header"><h2>Needs your attention</h2></div><ul className="records"><li><Link to="/otr?filter=urgent">Review urgent roadside incidents</Link></li><li><Link to="/shop">Review Shop handoffs</Link></li><li><Link to="/rail">{railSamples.length} simulated Rail alerts</Link></li></ul></section></>
}
export function IncomingUnits({ standalone = false }: { standalone?: boolean }) {
  return <><div className="page-heading"><h1>{standalone ? 'Incoming Units' : 'Expected arrivals'}</h1></div><section className="panel"><p className="empty">Simulated arrival schedule. Open the source application to review its queue.</p><ul className="records"><li><Link to="/otr">TR-204 · OTR · 10:30 AM</Link></li><li><Link to="/rail">RF-118 · Rail · 11:45 AM</Link></li></ul></section></>
}
export function Activity({ state }: { state: Operations }) {
  return <><div className="page-heading"><h1>Activity</h1></div><section className="panel"><ul className="records">{state.incidents.map(item => <li key={item.id}><Link to={`/otr/${item.id}`}><strong>{item.unit}</strong><span>{item.location}</span></Link><span>{item.status}</span></li>)}</ul></section></>
}
export function Settings() {
  return <><div className="page-heading"><h1>Settings</h1></div><section className="panel incident-form"><h2>Assessment workspace</h2><p>Fictional owner profile. Records are stored in this browser; there are no live connections.</p><Link className="inline-link" to="/">Back to Overview</Link></section></>
}

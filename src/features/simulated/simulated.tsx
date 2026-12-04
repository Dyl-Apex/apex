import { useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { railSamples } from '@/data/demo'
import type { Operations } from '@/operations/model'
import { createHandover } from './handover'

export function Rail() {
  const [selectedUnit, setSelectedUnit] = useState('RF-207')
  const sample = railSamples.find(item => item.unit === selectedUnit) ?? railSamples[0]
  return <>
    <div className="page-heading"><div><h1>Apex Rail</h1><p>Inspect a fictional reefer alert before preparing a rail-team handover.</p></div><Badge variant="secondary">Simulated telemetry</Badge></div>
    <section className="panel" aria-labelledby="reefers-title">
      <div className="panel-header"><h2 id="reefers-title">Sample reefers</h2></div>
      <p className="sample-context">Fixed fictional readings, with no live feed or freshness guarantee. Inspection changes this screen only.</p>
      <ul className="records">{railSamples.map(item => <li key={item.unit}><div><strong>{item.unit}</strong><span>{item.detail}</span><Button variant="ghost" aria-pressed={sample.unit === item.unit} aria-controls="reefer-details" onClick={() => setSelectedUnit(item.unit)}>Inspect {item.unit}</Button></div><Badge variant="secondary">{item.status}</Badge></li>)}</ul>
    </section>
    <section id="reefer-details" className="panel incident-form" aria-labelledby="reefer-details-title">
      <h2 id="reefer-details-title">Sample inspection: {sample.unit}</h2>
      <p><Badge variant="secondary">{sample.status}</Badge></p><p>{sample.detail}</p>
      <p>{sample.status === 'Check required' ? 'Handover example: report the displayed temperature and fuel reading to the rail team for review. This sample defines no target temperature or fuel threshold, so it cannot establish whether the load is safe.' : 'Handover example: ask the rail team to confirm the displayed hold and release requirements. This prototype does not contact the railroad or authorise release.'}</p>
      <p className="summary-context">There is no acknowledgement, dispatch or release action here. Actual operating decisions need current provider data and the responsible team.</p>
      <Link className="inline-link" to="/ai">Prepare a local OTR/Shop handover</Link>
    </section>
  </>
}

type GeneratedBrief = { source: Operations; generatedAt: string; brief: ReturnType<typeof createHandover> }

export function ApexAi({ state }: { state: Operations }) {
  const [generated, setGenerated] = useState<GeneratedBrief | null>(null)
  const [feedback, setFeedback] = useState('')
  const stale = generated !== null && generated.source !== state
  return <>
    <div className="page-heading"><div><h1>Apex AI</h1><p>Prepare a traceable handover from current browser-local OTR and Shop records.</p></div><Badge variant="secondary">Template simulation</Badge></div>
    <section className="panel incident-form" aria-labelledby="brief-title">
      <h2 id="brief-title">Shift handover</h2>
      <p>No AI provider is connected. This deterministic template lists active urgent incidents and unfinished Shop orders, oldest first. It excludes fixed dashboard baselines and Rail samples, and takes no actions.</p>
      <Button onClick={() => {
        const generatedAt = new Date().toISOString()
        setGenerated({ source: state, generatedAt, brief: createHandover(state) })
        setFeedback(`Sample handover generated at ${new Date(generatedAt).toLocaleTimeString()}. Review the linked source records before handing over.`)
      }}>{generated ? 'Regenerate sample brief' : 'Generate sample brief'}</Button>
      <p role="status">{feedback}</p>
      {generated && <>
        <p>Generated <time dateTime={generated.generatedAt}>{new Date(generated.generatedAt).toLocaleString()}</time>. {generated.brief.activeCount} active roadside incidents; {generated.brief.urgent.length} urgent. {generated.brief.orders.length} unfinished Shop orders; {generated.brief.completedCount} completed.</p>
        {stale && <p className="warning" role="status">Local records have changed since this brief was generated. Regenerate before using it.</p>}
        <h3>Urgent roadside records</h3>
        {generated.brief.urgent.length ? <ul className="records">{generated.brief.urgent.map(incident => <li key={incident.id}><div><Link className="inline-link" to={`/otr/${incident.id}`}><strong>{incident.unit}</strong><span>{incident.location}</span></Link><span>{incident.status} · Created {new Date(incident.createdAt).toLocaleString()}</span><p className="detail-notes">{incident.notes || 'No notes added.'}</p></div><div className="badges"><Badge variant="secondary">{incident.status}</Badge><Badge variant="secondary">{incident.priority}</Badge></div></li>)}</ul> : <p className="empty">No active urgent roadside incidents in this snapshot.</p>}
        <h3>Unfinished Shop orders</h3>
        {generated.brief.orders.length ? <ul className="records">{generated.brief.orders.map(order => {
          const incident = generated.source.incidents.find(item => item.id === order.incidentId)
          return <li key={order.id}><div><Link className="inline-link" to={`/shop/${order.id}`}><strong>{incident?.unit ?? 'Source unavailable'}</strong><span>Review work order</span></Link><span>Created {new Date(order.createdAt).toLocaleString()}</span><Link className="inline-link" to={`/otr/${order.incidentId}`}>View source incident</Link></div><Badge variant="secondary">{order.status}</Badge></li>
        })}</ul> : <p className="empty">No unfinished Shop orders in this snapshot.</p>}
      </>}
    </section>
  </>
}
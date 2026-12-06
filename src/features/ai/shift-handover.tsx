import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast-manager'
import type { Operations } from '@/operations/model'
import { createHandover } from './handover'

type GeneratedBrief = { source: Operations; generatedAt: string; brief: ReturnType<typeof createHandover> }

export function ShiftHandover({ state }: { state: Operations }) {
  const [generated, setGenerated] = useState<GeneratedBrief | null>(null)
  const stale = generated !== null && generated.source !== state
  useEffect(() => {
    if (stale) toast.add({ id: 'ai-brief-stale', title: 'The sample handover is out of date.', description: 'Local records have changed. Regenerate before using it.', type: 'warning', timeout: 0 })
    else toast.close('ai-brief-stale')
    return () => toast.close('ai-brief-stale')
  }, [stale])
  return <>
    <section className="panel incident-form ai-handover" aria-labelledby="brief-title">
      <h2 id="brief-title">Shift handover</h2>
      <p>No AI provider is connected. This deterministic template lists active urgent incidents and unfinished Shop orders, oldest first. It excludes fixed dashboard baselines and Rail samples, and takes no actions.</p>
      <Button onClick={() => {
        const generatedAt = new Date().toISOString()
        setGenerated({ source: state, generatedAt, brief: createHandover(state) })
        toast.add({ title: 'Sample handover generated.', description: `Generated at ${new Date(generatedAt).toLocaleTimeString()}. Review the linked source records before handing over.`, type: 'success' })
      }}>{generated ? 'Regenerate sample brief' : 'Generate sample brief'}</Button>
      {generated && <>
        <p>Generated <time dateTime={generated.generatedAt}>{new Date(generated.generatedAt).toLocaleString()}</time>. {generated.brief.activeCount} active roadside incidents; {generated.brief.urgent.length} urgent. {generated.brief.orders.length} unfinished Shop orders; {generated.brief.completedCount} completed.</p>
        <h3>Urgent roadside records</h3>
        {generated.brief.urgent.length ? <ul className="records">{generated.brief.urgent.map(incident => <li key={incident.id}><div><Link className="inline-link" to={`/otr/${incident.id}`}><strong>{incident.unit}</strong><span>{incident.location}</span></Link><span>{incident.status} · Created {new Date(incident.createdAt).toLocaleString()}</span><p className="detail-notes">{incident.notes || 'No notes added.'}</p></div><div className="badges"><StatusBadge status={incident.status} /><StatusBadge status={incident.priority} /></div></li>)}</ul> : <p className="empty">No active urgent roadside incidents in this snapshot.</p>}
        <h3>Unfinished Shop orders</h3>
        {generated.brief.orders.length ? <ul className="records">{generated.brief.orders.map(order => {
          const incident = generated.source.incidents.find(item => item.id === order.incidentId)
          return <li key={order.id}><div><Link className="inline-link" to={`/shop/${order.id}`}><strong>{incident?.unit ?? 'Source unavailable'}</strong><span>Review work order</span></Link><span>Created {new Date(order.createdAt).toLocaleString()}</span><Link className="inline-link" to={`/otr/${order.incidentId}`}>View source incident</Link></div><StatusBadge status={order.status} /></li>
        })}</ul> : <p className="empty">No unfinished Shop orders in this snapshot.</p>}
      </>}
    </section>
  </>
}

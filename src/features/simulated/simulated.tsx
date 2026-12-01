import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { railSamples } from '@/data/demo'
import type { Operations } from '@/operations/model'

export function Rail() {
  return (
    <>
      <div className="page-heading"><div><h1>Apex Rail</h1><p>Reefer readings for the rail operations team.</p></div><Badge variant="secondary">Simulated telemetry</Badge></div>
      <section className="panel" aria-labelledby="reefers-title">
        <div className="panel-header"><h2 id="reefers-title">Tracked reefers</h2></div>
        <ul className="records">
          {railSamples.map((sample) => <li key={sample.unit}><div><strong>{sample.unit}</strong><span>{sample.detail}</span></div><Badge variant={sample.status === 'Check required' ? 'destructive' : 'outline'}>{sample.status}</Badge></li>)}
        </ul>
      </section>
    </>
  )
}

export function ApexAi({ state }: { state: Operations }) {
  const [summary, setSummary] = useState('')
  const active = state.incidents.filter(({ status }) => status !== 'Resolved').length
  return (
    <>
      <div className="page-heading"><div><h1>Apex AI</h1><p>Preview an operational summary from the current demo records.</p></div><Badge variant="secondary">Simulated assistant</Badge></div>
      <section className="panel incident-form" aria-labelledby="brief-title">
        <h2 id="brief-title">Shift brief</h2>
        <Button onClick={() => setSummary(`There are ${active} active roadside incidents and ${state.workOrders.length} shop work orders. Review the urgent queue before handing over the shift.`)}>Generate sample brief</Button>
        <div role="status">{summary}</div>
      </section>
    </>
  )
}

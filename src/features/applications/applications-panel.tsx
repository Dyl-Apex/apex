import { selectOperationsSummary } from '@/operations/selectors'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { apps } from '@/app/catalog'
import { railSamples, sampleSummary } from '@/data/demo'
import type { Operations } from '@/operations/model'
import type { PointerEvent } from 'react'

function resetMagnet(event: PointerEvent<HTMLSpanElement>) {
  event.currentTarget.style.removeProperty('--app-magnet-x')
  event.currentTarget.style.removeProperty('--app-magnet-y')
}

function moveMagnet(event: PointerEvent<HTMLSpanElement>) {
  if (event.pointerType !== 'mouse' || event.buttons !== 0 ||
    !window.matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
    resetMagnet(event)
    return
  }

  // Measure the stationary hit area so the moving surface cannot chase itself.
  const bounds = event.currentTarget.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
  const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1))
  event.currentTarget.style.setProperty('--app-magnet-x', `${x * 5}px`)
  event.currentTarget.style.setProperty('--app-magnet-y', `${y * 3}px`)
}

export function ApplicationsPanel({ state, standalone = true }: { state: Operations; standalone?: boolean }) {
  const { activeIncidents: active, unfinishedWorkOrders } = selectOperationsSummary(state)
  const unfinishedOrders = unfinishedWorkOrders.length
  const appStatus = {
    '/shop': { text: `${sampleSummary.shopJobs + unfinishedOrders} sample + unfinished local jobs`, tone: 'ready', compact: `${sampleSummary.shopJobs + unfinishedOrders} jobs` },
    '/rail': { text: `${railSamples.length} sample alerts`, tone: 'attention', compact: `${railSamples.length} alert${railSamples.length === 1 ? '' : 's'}` },
    '/otr': { text: `${sampleSummary.openCalls + active.length} sample + local calls`, tone: 'ready', compact: `${sampleSummary.openCalls + active.length} calls` },
  }
  return <>
    {standalone && <div className="page-heading">
      <div>
        <h1>Applications</h1>
        <p>Your operations, connected in one workspace. Counts include fictional sample jobs.</p>
      </div>
    </div>}
    <section aria-label="Apex Applications" className="applications-panel panel">
      <div className="applications-heading">
        <h2>Apex Applications</h2>
      </div>
      <p className="sample-context">Local OTR/Shop records + fixed sample totals · Rail and AI are simulations.</p>
      <div className="apps">{apps.map(({ name, path, icon: Icon }) => <Card key={path} className={`app-card ring-0 ${path === '/ai' ? 'app-disconnected' : ''}`}>
          <Link to={path} aria-label={`Open ${name}`}>
            <div className="app-card-heading">
              <Icon className="app-icon" strokeWidth={1.5} aria-hidden="true" />
              <div>
                <h3>
                  <span className="full-label">{name}</span>
                  <span className="compact-label">{name.replace('Apex ', '')}</span>
                </h3>
                {path !== '/ai' && <span className="app-status">
                  <i className={appStatus[path].tone} aria-hidden="true" />
                  <span className="full-label">{appStatus[path].text}</span>
                  <span className="compact-label">{appStatus[path].compact}</span>
                </span>}
              </div>
              <ChevronRight className="app-chevron" aria-hidden="true" />
            </div>
            <span className="app-action-target" onPointerMove={moveMagnet} onPointerLeave={resetMagnet} onPointerCancel={resetMagnet} onPointerDown={resetMagnet}>
              <span className="open-app">
                <span className="desktop-app-action">{path === '/ai' ? 'Open sample' : 'Open app'}</span>
                <span className="compact-app-action">Open</span>
                <ArrowRight className="desktop-app-action" aria-hidden="true" />
                <ArrowRight className="compact-app-action" aria-hidden="true" />
              </span>
            </span>
          </Link>
        </Card>)}</div>
    </section>
  </>
}

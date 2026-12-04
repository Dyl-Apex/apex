import { lazy, Suspense, useSyncExternalStore } from 'react'

const SparklineChart = lazy(() => import('./kpi-sparkline-chart'))

export type KpiSparklineProps = {
  label: string
  history: readonly number[]
  value: number
  negative?: boolean
}

const desktopQuery = '(min-width: 1101px)'
function subscribeDesktop(callback: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const desktopSnapshot = () => window.matchMedia(desktopQuery).matches
const serverSnapshot = () => false

export function KpiSparkline(props: KpiSparklineProps) {
  const desktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, serverSnapshot)
  if (!desktop) return null

  const { label, value } = props
  return <div className="kpi-sparkline" role="img" aria-label={`Fictional seven-day ${label} trend, ending at the current count of ${value}.`} title="Fictional sample history · latest point is the current count">
    <Suspense fallback={<div className="kpi-sparkline-placeholder" />}><SparklineChart {...props} /></Suspense>
    <span className="kpi-sparkline-caption" aria-hidden="true">Sample 7d</span>
  </div>
}

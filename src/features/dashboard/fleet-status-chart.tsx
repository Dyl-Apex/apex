import { useEffect, useId, useRef, useState } from 'react'
import { sampleSummary } from '@/data/demo'

const statuses = [
  { label: 'In service', count: sampleSummary.unitsInService, top: '#48e47a', bottom: '#139747', dark: '#0a5c2a' },
  { label: 'In repair', count: 48, top: '#ffe375', bottom: '#e9a50a', dark: '#785406' },
  { label: 'Out of service', count: 16, top: '#c4ccd0', bottom: '#7c898f', dark: '#38444b' },
  { label: 'Unknown', count: 8, top: '#75828b', bottom: '#39464e', dark: '#1d262d' },
]
const total = statuses.reduce((sum, status) => sum + status.count, 0)

function ringSlice(start: number, end: number) {
  const point = (radius: number, angle: number) => {
    const radians = angle * Math.PI / 180
    return `${100 + Math.cos(radians) * radius},${100 + Math.sin(radians) * radius}`
  }
  const large = end - start > 180 ? 1 : 0
  return `M${point(78, start)} A78,78 0 ${large} 1 ${point(78, end)} L${point(59, end)} A59,59 0 ${large} 0 ${point(59, start)} Z`
}

const slices = statuses.map((status, index) => {
  const start = -90 + statuses.slice(0, index).reduce((sum, item) => sum + item.count, 0) / total * 360
  return ringSlice(start + .3, start + status.count / total * 360 - .3)
})

export function FleetStatusChart() {
  const id = useId().replace(/:/g, '')
  const [active, setActive] = useState<number | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [portrait, setPortrait] = useState(false)
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setPortrait(height >= 360 && height >= width * .9)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const selected = statuses[active ?? 0]
  return <div className={`fleet-status-chart ${portrait ? 'is-portrait' : ''}`} ref={frame}>
    <div className="fleet-status-content">
      <div className="fleet-status-ring">
        <svg viewBox="0 0 200 204" role="group" aria-labelledby={`${id}-title`}>
          <title id={`${id}-title`}>Fictional fleet status: {total} units. Hover or focus a segment or status for details.</title>
          <defs>
            {statuses.map((status, index) => <linearGradient key={status.label} id={`${id}-segment-${index}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={status.top} /><stop offset=".45" stopColor={status.bottom} /><stop offset=".75" stopColor={status.top} /><stop offset="1" stopColor={status.bottom} /></linearGradient>)}
            <radialGradient id={`${id}-hole`}><stop stopColor="#151b1f" /><stop offset="1" stopColor="#0c1114" /></radialGradient>
            <filter id={`${id}-shadow`} x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="1" dy="5" stdDeviation="4" floodOpacity=".7" /></filter>
          </defs>
          <circle cx="100" cy="100" r="59" fill={`url(#${id}-hole)`} />
          <g className="fleet-ring-entrance" filter={`url(#${id}-shadow)`}>
            {statuses.map((status, index) => <g key={status.label} className={`fleet-ring-segment ${active === index ? 'is-active' : ''}`} tabIndex={0} role="img" aria-label={`${status.label}: ${status.count} units, ${Math.round(status.count / total * 100)} percent`} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} onKeyDown={event => { if (event.key === 'Escape') setActive(null) }}>
              <path d={slices[index]} fill="transparent" />
              <g className="fleet-ring-face">
                <path d={slices[index]} transform="translate(0 3)" fill={status.dark} />
                <path d={slices[index]} fill={`url(#${id}-segment-${index})`} stroke={status.top} strokeWidth=".65" />
                <path d={slices[index]} fill="none" stroke="#ffffff" strokeOpacity=".15" strokeWidth="1" />
              </g>
            </g>)}
          </g>
          <circle cx="100" cy="100" r="57.5" fill="none" stroke="#ffffff" strokeOpacity=".06" />
        </svg>
        <div className="fleet-ring-label" aria-hidden="true"><strong>{selected.count}</strong><span>{selected.label}</span></div>
      </div>
      <ul className="fleet-status-list" aria-label="Fictional fleet status counts">{statuses.map((status, index) => <li key={status.label}><button type="button" className={active === index ? 'is-active' : ''} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} onClick={() => setActive(index)} onKeyDown={event => { if (event.key === 'Escape') setActive(null) }} aria-label={`${status.label}: ${status.count} units, ${Math.round(status.count / total * 100)} percent`}><i style={{ background: `radial-gradient(circle at 30% 20%, ${status.top}, ${status.bottom})` }} aria-hidden="true" /><span>{status.label}</span><b>{status.count} <small>({Math.round(status.count / total * 100)}%)</small></b></button></li>)}</ul>
    </div>
    <p className="fleet-sample-note">Fictional fleet snapshot · {total} units</p>
  </div>
}

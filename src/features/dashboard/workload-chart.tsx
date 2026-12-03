import { useEffect, useId, useRef, useState } from 'react'
import { sampleWorkload, summarizeWorkload, workloadSeries } from './workload-data'

export function WorkloadChart() {
  const id = useId().replace(/:/g, '')
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 436, height: 220 })
  const [visible, setVisible] = useState(workloadSeries.map(() => true))
  const [active, setActive] = useState<number | null>(null)
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setSize({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const { totals, ceiling, shares } = summarizeWorkload(sampleWorkload, visible)
  const { width, height } = size
  const plot = { left: 42, right: width - 14, top: 18, bottom: height - 28 }
  const plotHeight = plot.bottom - plot.top
  const slot = (plot.right - plot.left) / sampleWorkload.length
  const barWidth = Math.max(1, slot * .78)
  const activeDay = active === null ? null : sampleWorkload[active]
  const ticketWidth = Math.min(190, width - 16)
  const ticketLeft = active === null ? 8 : Math.max(8, Math.min(width - ticketWidth - 8, plot.left + slot * (active + .5) - ticketWidth / 2))
  return <div className="reference-workload-chart">
    <div className="workload-chart-frame" ref={frame}>
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-labelledby={`${id}-title ${id}-description`}>
        <title id={`${id}-title`}>Workload by Application</title>
        <desc id={`${id}-description`}>Fictional sample week. Hover or focus a day for counts. Use the legend buttons to show or hide applications. Axis and totals follow the visible series.</desc>
        <defs>
          {workloadSeries.map((item, index) => <linearGradient key={item.label} id={`${id}-fill-${index}`} x2="0" y2="1"><stop stopColor={item.top} /><stop offset="1" stopColor={item.bottom} /></linearGradient>)}
          {workloadSeries.map((item, index) => <linearGradient key={item.label} id={`${id}-cap-${index}`} x2="0" y2="1"><stop stopColor={item.top} /><stop offset="1" stopColor={item.bottom} /></linearGradient>)}
          <filter id={`${id}-shadow`} x="-30%" y="-15%" width="170%" height="140%"><feDropShadow dx="2" dy="3" stdDeviation="2" floodOpacity=".4" /></filter>
        </defs>
        {[4, 3, 2, 1, 0].map(step => {
          const y = plot.bottom - plotHeight * step / 4
          return <g key={step}><line x1={plot.left} x2={plot.right} y1={y} y2={y} stroke={step === 0 ? '#8b9295' : '#596367'} strokeOpacity={step === 0 ? .8 : .5} strokeWidth=".8" /><text x={plot.left - 10} y={y + 4} textAnchor="end" className="workload-axis">{ceiling * step / 4}</text></g>
        })}
        {sampleWorkload.map((day, dayIndex) => {
          const x = plot.left + slot * dayIndex + (slot - barWidth) / 2
          const totalHeight = totals[dayIndex] / ceiling * plotHeight
          const capTop = plot.bottom - totalHeight
          const topSeriesIndex = workloadSeries.reduce((last, item, index) => visible[index] && day[item.key] > 0 ? index : last, -1)
          const capDepth = topSeriesIndex < 0 ? 0 : Math.min(4, barWidth * .09, day[workloadSeries[topSeriesIndex].key] / ceiling * plotHeight * .45)
          const capInset = Math.min(4, barWidth * .1)
          let accumulated = 0
          const description = `${day.day}: ${totals[dayIndex]} jobs. ${workloadSeries.filter((_, index) => visible[index]).map(item => `${item.label} ${day[item.key]}`).join(', ')}`
          return <g key={day.day}>
            {totals[dayIndex] > 0 && <g className="workload-reference-bar" tabIndex={0} role="img" aria-label={description} onMouseEnter={() => setActive(dayIndex)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(dayIndex)} onBlur={() => setActive(null)} onKeyDown={event => { if (event.key === 'Escape') setActive(null) }} style={{ transformOrigin: `${x + barWidth / 2}px ${plot.bottom}px`, animationDelay: `${dayIndex * 45}ms` }}>
              <rect x={x} y={capTop} width={barWidth} height={totalHeight} fill="transparent" />
              <g className="workload-bar-body" filter={`url(#${id}-shadow)`} style={{ transformOrigin: `${x + barWidth / 2}px ${plot.bottom}px` }}>
                {workloadSeries.map((item, index) => {
                  if (!visible[index]) return null
                  const segmentHeight = day[item.key] / ceiling * plotHeight
                  accumulated += segmentHeight
                  const y = plot.bottom - accumulated
                  return index === topSeriesIndex
                    ? <path key={item.key} d={`M${x},${y + capDepth} L${x + capInset},${y} H${x + barWidth - capInset} L${x + barWidth},${y + capDepth} V${y + segmentHeight} H${x} Z`} fill={`url(#${id}-fill-${index})`} />
                    : <rect key={item.key} x={x} y={y} width={barWidth} height={segmentHeight} fill={`url(#${id}-fill-${index})`} />
                })}
                <path d={`M${x},${capTop + capDepth} L${x + capInset},${capTop} H${x + barWidth - capInset} L${x + barWidth},${capTop + capDepth} Z`} fill={`url(#${id}-cap-${topSeriesIndex})`} />
                <path d={`M${x + capInset},${capTop} H${x + barWidth - capInset}`} stroke={workloadSeries[topSeriesIndex]?.top} strokeWidth=".8" />
                <path d={`M${x},${capTop + capDepth} H${x + barWidth}`} stroke={workloadSeries[topSeriesIndex]?.bottom} strokeOpacity=".8" strokeWidth=".8" />
              </g>
              <rect className="workload-focus-ring" x={x - 3} y={capTop - 3} width={barWidth + 6} height={totalHeight + 6} rx="2" fill="none" stroke="#f17a81" strokeWidth="1.5" />
            </g>}
            <text x={x + barWidth / 2} y={height - 9} textAnchor="middle" className="workload-day">{day.day}</text>
          </g>
        })}
        {!visible.some(Boolean) && <text x={(plot.left + plot.right) / 2} y={height / 2} textAnchor="middle" className="workload-day">Select an application below</text>}
      </svg>
      {activeDay && <div className="workload-tooltip" role="status" style={{ left: ticketLeft, width: ticketWidth }}>
        <div className="workload-ticket">
          <span className="workload-ticket-tab" aria-hidden="true" />
          <p className="workload-ticket-day">{activeDay.day}</p>
          <div className="workload-ticket-total"><strong>{totals[active!]}</strong><span>Jobs</span></div>
          <dl className="workload-ticket-rows">{workloadSeries.map((item, index) => visible[index] && <div key={item.key}><dt><i style={{ background: item.top }} aria-hidden="true" />{item.label}</dt><dd>{activeDay[item.key]}</dd></div>)}</dl>
          <div className="workload-ticket-barcode" aria-hidden="true" />
        </div>
      </div>}
    </div>
    <div className="workload-chart-legend" aria-label="Visible workload applications">{workloadSeries.map((item, index) => <button key={item.key} type="button" aria-pressed={visible[index]} onClick={() => { setVisible(current => current.map((value, itemIndex) => itemIndex === index ? !value : value)); setActive(null) }}><i style={{ background: `linear-gradient(${item.top}, ${item.bottom})` }} /><span>{item.label} ({shares[index]}%)</span></button>)}</div>
    <p className="workload-sample-note">Fictional sample week · Legend shows share of all sample jobs</p>
  </div>
}

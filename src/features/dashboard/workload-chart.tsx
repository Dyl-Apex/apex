import { useEffect, useId, useRef, useState } from 'react'
import { Presence } from '@radix-ui/react-presence'
import { sampleWorkload, summarizeWorkload, workloadSeries } from './workload-data'
import { placeWorkloadTooltip } from './workload-tooltip'
import { useChartSelection } from './use-chart-selection'
import { ChartDetailClose } from './chart-detail-close'

export function WorkloadChart() {
  const id = useId().replace(/:/g, '')
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 436, height: 220 })
  const [visible, setVisible] = useState(workloadSeries.map(() => true))
  const [animationRuns, setAnimationRuns] = useState(() => sampleWorkload.map(() => 0))
  // Keep the last ticket's content and anchor while its exit animation finishes.
  const [ticketSnapshot, setTicketSnapshot] = useState({ dayIndex: 0, visible, dismissible: false })
  const { dayIndex: ticketDayIndex, visible: ticketVisible } = ticketSnapshot
  const selection = useChartSelection((index, persistent) => {
    setTicketSnapshot({ dayIndex: index, visible, dismissible: persistent })
    // Restart the visual without replacing the focused group or its hover target.
    setAnimationRuns(current => current.map((run, day) => day === index ? run + 1 : run))
  })
  const active = selection.active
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
  const activeDay = sampleWorkload[ticketDayIndex]
  const ticketTotal = workloadSeries.reduce((sum, item, index) => sum + (ticketVisible[index] ? activeDay[item.key] : 0), 0)
  // Allow for the bar's widest wobble as well as the gap around the ticket.
  const activeBarLeft = plot.left + slot * (ticketDayIndex + .5) - barWidth * 1.1 / 2
  const ticketPlacement = placeWorkloadTooltip(width, activeBarLeft, barWidth * 1.1)
  const ticketSide = ticketPlacement.side
  const compactTicket = ticketPlacement.width < 160 || height < 260
  const ticket = <Presence present={active !== null}><div key={ticketDayIndex} data-state={active === null ? 'closed' : 'open'} data-interaction={ticketSnapshot.dismissible ? 'tap' : 'hover'} inert={active === null} aria-hidden={active === null || undefined} className={`workload-tooltip data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-0 data-[state=open]:duration-400 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-0 data-[state=closed]:duration-400 data-[state=closed]:ease-in ${compactTicket ? 'is-compact' : ''} ${ticketSide === 'below' ? 'is-docked' : ''}`} role="region" aria-label={`${activeDay.day} workload details`} style={{ left: ticketPlacement.left, width: ticketPlacement.width, transformOrigin: 'center' }}>
    <div className="workload-ticket">
      <span className="workload-ticket-tab" aria-hidden="true" />
      {ticketSnapshot.dismissible && <ChartDetailClose label="Close workload details" onClose={selection.close} />}
      <p className="workload-ticket-day">{activeDay.day}</p>
      <div className="workload-ticket-total"><strong>{ticketTotal}</strong><span>Jobs</span></div>
      <dl className="workload-ticket-rows">{workloadSeries.map((item, index) => ticketVisible[index] && <div key={item.key}><dt><i style={{ background: item.top }} aria-hidden="true" />{item.label}</dt><dd>{activeDay[item.key]}</dd></div>)}</dl>
      <div className="workload-ticket-barcode" aria-hidden="true" />
    </div>
  </div></Presence>
  return <div className="reference-workload-chart" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); selection.close() } }}>
    <div className="workload-chart-frame" ref={frame}>
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-labelledby={`${id}-title ${id}-description`}>
        <title id={`${id}-title`}>Workload by Application</title>
        <desc id={`${id}-description`}>Fictional sample week. On desktop, hover or use keyboard focus for daily counts; moving away closes the preview. On tablets and phones, tap a day or press Enter or Space to keep details open, then use Close workload details or Escape. Use the legend buttons to show or hide applications. Axis and totals follow the visible series.</desc>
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
            {totals[dayIndex] > 0 && <g className={`workload-reference-bar ${active === dayIndex ? 'is-active' : ''}`} data-workload-day={dayIndex} aria-label={description} {...selection.itemProps(dayIndex)}>
              <rect className="workload-hit-area" x={plot.left + slot * dayIndex} y={plot.top} width={slot} height={height - plot.top} fill="transparent" pointerEvents="all" />
              <g className="workload-bar-entrance" style={{ transformOrigin: `${x + barWidth / 2}px ${plot.bottom}px`, animationDelay: `${dayIndex * 45}ms` }}>
              <g key={animationRuns[dayIndex]} className="workload-bar-body" data-jelly={animationRuns[dayIndex] > 0} filter={`url(#${id}-shadow)`} style={{ transformOrigin: `${x + barWidth / 2}px ${plot.bottom}px` }}>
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
              </g>
            </g>}
            <text x={x + barWidth / 2} y={height - 9} textAnchor="middle" className="workload-day">{day.day}</text>
          </g>
        })}
        {!visible.some(Boolean) && <text x={(plot.left + plot.right) / 2} y={height / 2} textAnchor="middle" className="workload-day">Select an application below</text>}
      </svg>
      {ticketSide !== 'below' && ticket}
    </div>
    {ticketSide === 'below' && ticket}
    <div className="workload-chart-legend" aria-label="Visible workload applications">{workloadSeries.map((item, index) => <button key={item.key} type="button" aria-pressed={visible[index]} onClick={() => { setVisible(current => current.map((value, itemIndex) => itemIndex === index ? !value : value)); selection.clear() }}><i style={{ background: `linear-gradient(${item.top}, ${item.bottom})` }} /><span>{item.label} ({shares[index]}%)</span></button>)}</div>
    <p className="workload-sample-note">Fictional sample week · <span className="chart-touch-hint">Tap a day for details; close with the top-right control · </span>Legend shows share of all sample jobs</p>
  </div>
}

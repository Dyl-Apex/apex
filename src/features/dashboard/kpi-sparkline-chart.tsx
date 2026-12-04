import { useId, useMemo } from 'react'
import { Area, AreaChart, YAxis } from 'recharts'
import { ChartContainer } from '@/components/ui/chart'
import type { KpiSparklineProps } from './kpi-sparkline'

// Loaded only for desktop summaries, keeping Recharts out of the initial bundle.
export default function SparklineChart({ label, history, value, negative = false }: KpiSparklineProps) {
  const id = `kpi-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const data = useMemo(() => [...history, value].map(count => ({ value: count })), [history, value])
  const color = negative ? '#ff4b54' : '#3cde80'

  return <ChartContainer config={{ value: { label, color } }} initialDimension={{ width: 110, height: 28 }} aria-hidden="true">
    <AreaChart data={data} accessibilityLayer={false} margin={{ top: 4, right: 5, bottom: 3, left: 3 }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.24} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
      <YAxis hide domain={['dataMin', 'dataMax']} width={0} />
      <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#${id})`} activeDot={false} isAnimationActive="auto" animationDuration={900} animationEasing="ease-in-out" dot={({ cx, cy, index }) => index === data.length - 1 ? <circle className="kpi-sparkline-endpoint" key={`latest-${value}`} cx={cx} cy={cy} r={2.5} fill={color} stroke="#0c1114" strokeWidth={1.5} /> : <g key={index} />} />
    </AreaChart>
  </ChartContainer>
}

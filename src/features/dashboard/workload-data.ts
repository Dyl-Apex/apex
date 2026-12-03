export const workloadSeries = [
  { key: 'shop', label: 'Shop', top: '#ff3545', bottom: '#eb2233' },
  { key: 'rail', label: 'Rail', top: '#ff9c9e', bottom: '#f9858d' },
  { key: 'otr', label: 'OTR', top: '#929ea7', bottom: '#85929b' },
  { key: 'other', label: 'Other', top: '#444f58', bottom: '#29343d' },
] as const

export type WorkloadDay = { day: string } & Record<(typeof workloadSeries)[number]['key'], number>

export const sampleWorkload: WorkloadDay[] = [
  { day: 'Mon', shop: 41, rail: 28, otr: 27, other: 14 },
  { day: 'Tue', shop: 53, rail: 38, otr: 39, other: 15 },
  { day: 'Wed', shop: 65, rail: 48, otr: 49, other: 15 },
  { day: 'Thu', shop: 48, rail: 37, otr: 39, other: 16 },
  { day: 'Fri', shop: 43, rail: 28, otr: 31, other: 16 },
  { day: 'Sat', shop: 74, rail: 51, otr: 53, other: 16 },
  { day: 'Sun', shop: 59, rail: 47, otr: 44, other: 15 },
]

export function summarizeWorkload(data: WorkloadDay[], visible: boolean[]) {
  const seriesTotals = workloadSeries.map(item => data.reduce((sum, day) => sum + day[item.key], 0))
  const total = seriesTotals.reduce((sum, value) => sum + value, 0)
  const totals = data.map(day => workloadSeries.reduce((sum, item, index) => sum + (visible[index] ? day[item.key] : 0), 0))
  const step = Math.max(1, Math.ceil(Math.max(0, ...totals) / 4 / 10) * 10)
  return { totals, ceiling: step * 4, shares: seriesTotals.map(value => total ? Math.round(value / total * 1000) / 10 : 0) }
}

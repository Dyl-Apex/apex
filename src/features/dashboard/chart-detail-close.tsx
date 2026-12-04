import { Button } from '@/components/ui/button'

export function ChartDetailClose({ label, onClose }: { label: string; onClose: () => void }) {
  return <Button type="button" variant="ghost" size="icon" className="chart-detail-close" aria-label={label} title={label} onClick={onClose} />
}

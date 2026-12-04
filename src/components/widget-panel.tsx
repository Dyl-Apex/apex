import { useId, useState, type ReactNode } from 'react'
import { ChevronRight, Info } from 'lucide-react'
import { Popover } from 'radix-ui'
import { Link } from 'react-router'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup } from '@/components/ui/select'

type WidgetPanelProps = {
  title: string
  badge?: string
  className: string
  children: ReactNode
  collapsible?: boolean
  attentionSummary?: boolean
}

export function WidgetPanel({ title, badge, className, children, collapsible = true, attentionSummary = false }: WidgetPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return <section className={className} aria-label={title}>
    {collapsible && <h2 className="tablet-widget-heading">
      <button aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
        <span>{title}</span>
        {badge && <small className={attentionSummary ? 'alert-summary' : ''}>
          <span className="widget-badge-full">{badge}</span>
          <span className="widget-badge-phone" aria-label={badge}>{badge.match(/\d+/)?.[0] ?? badge}</span>
        </small>}
        <ChevronRight aria-hidden="true" />
      </button>
    </h2>}
    <div id={id} className={`widget-body ${collapsible ? 'tablet-collapsible' : ''} ${expanded ? 'is-expanded' : ''}`}>{children}</div>
  </section>
}

export function WidgetHeader({ title }: { title: string }) {
  return <div className="widget-header">
    <h2>{title}</h2>
    <Popover.Root>
      <Popover.Trigger className="widget-menu" aria-label={`About ${title}`}><Info aria-hidden="true" /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="floating-panel" align="end" sideOffset={5}>
          <p>Fictional sample data · Local prototype</p>
          <Link className="inline-link" to="/settings">Workspace details</Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>
}

type WidgetSelectProps = {
  label: string
  children: ReactNode
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
}

export function WidgetSelect({ label, children, value, defaultValue, onChange }: WidgetSelectProps) {
  return <Select value={value} defaultValue={defaultValue} onValueChange={onChange}>
    <SelectTrigger className="dashboard-select" aria-label={label}><SelectValue /></SelectTrigger>
    <SelectContent position="popper" align="start"><SelectGroup>{children}</SelectGroup></SelectContent>
  </Select>
}

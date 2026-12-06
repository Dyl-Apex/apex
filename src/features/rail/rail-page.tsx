import { useId, useRef, useState, useSyncExternalStore } from 'react'
import { ListFilter } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTrigger, DialogContent, DialogClose, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { SelectItem } from '@/components/ui/select'
import { WidgetSelect } from '@/components/widget-panel'
import { popupMotionClassName, popupOverlayMotionClassName } from '@/components/popup-motion'
import { railSamples, type RailSample } from '@/data/demo'
import './rail.css'

const railFilters = ['All', 'Check required', 'Rail hold'] as const

const desktopInspectionQuery = '(min-width: 1101px)'
function subscribeDesktopInspection(listener: () => void) {
  const media = window.matchMedia(desktopInspectionQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const desktopInspectionSnapshot = () => window.matchMedia(desktopInspectionQuery).matches
const serverInspectionSnapshot = () => false

function sampleSummary(sample: RailSample): string {
  return sample.status === 'Check required'
    ? `Temperature: ${sample.readings.temperatureC}°C · Fuel: ${sample.readings.fuelPercent}%`
    : sample.detail
}

function InspectionContent({ sample, showUnit = true }: { sample: RailSample; showUnit?: boolean }) {
  return <div className="rail-inspection-body">
    {showUnit && <div className="rail-inspection-unit"><h3>{sample.unit}</h3><StatusBadge status={sample.status} /></div>}
    {sample.status === 'Check required' ? <>
      <dl className="rail-readings">
        <div><dt>Temperature</dt><dd>{sample.readings.temperatureC}°C</dd></div>
        <div><dt>Fuel</dt><dd>{sample.readings.fuelPercent}%</dd></div>
      </dl>
      <p>Report displayed readings to the rail team for review.</p>
      <p>No target temperature or fuel threshold is defined; load safety cannot be determined.</p>
    </> : <>
      <p className="rail-hold-detail">{sample.detail}</p>
      <p>Ask the rail team to confirm the displayed hold and release requirements. This prototype does not contact the railroad or authorise release.</p>
    </>}
    <p>Use current provider data and the responsible team for operating decisions.</p>
    <p className="summary-context">Local only · No acknowledgement, dispatch or release.</p>
    <Link className="inline-link rail-handover" to="/ai">Prepare a local OTR/Shop handover</Link>
  </div>
}

function RailAlert({ sample, desktop, open, onOpenChange }: { sample: RailSample; desktop: boolean; open: boolean; onOpenChange: (open: boolean) => void }) {
  const inlineId = useId()
  const compactTrigger = useRef<HTMLButtonElement>(null)
  return <Dialog open={desktop && open} onOpenChange={onOpenChange}>
    <li>
      <div className="rail-alert-row">
        <div className="rail-unit-copy"><strong>{sample.unit}</strong><span>{sampleSummary(sample)}</span></div>
        <StatusBadge status={sample.status} />
        <DialogTrigger asChild><Button variant="ghost" className="inline-link rail-inspect rail-inspect-desktop">Inspect {sample.unit}</Button></DialogTrigger>
        <Button ref={compactTrigger} variant="ghost" className="inline-link rail-inspect rail-inspect-compact" aria-expanded={open} aria-controls={inlineId} onClick={() => onOpenChange(!open)}>Inspect {sample.unit}</Button>
      </div>
      <div id={inlineId} className="rail-inline-inspection" hidden={!open} role="region" aria-label={`Viewing ${sample.unit}`}><InspectionContent sample={sample} showUnit={false} /></div>
    </li>
    <DialogContent className={`rail-inspection ${popupMotionClassName}`} overlayClassName={`rail-inspection-overlay ${popupOverlayMotionClassName}`} aria-modal="true" inert={!desktop || !open} aria-hidden={!desktop || !open || undefined} onCloseAutoFocus={event => {
      if (!desktop) {
        event.preventDefault()
        compactTrigger.current?.focus({ preventScroll: true })
      }
    }}>
      <div className="rail-inspection-heading">
        <DialogTitle>Viewing {sample.unit}</DialogTitle>
        <DialogClose asChild><Button variant="ghost" className="inline-link rail-inspection-close" aria-label="Close inspection">Close</Button></DialogClose>
      </div>
      <DialogDescription className="sr-only">Fictional sample readings for {sample.unit}. Local inspection only; no live feed.</DialogDescription>
      <InspectionContent sample={sample} />
    </DialogContent>
  </Dialog>
}

export function RailPage() {
  const [activeUnit, setActiveUnit] = useState<string | null>(null)
  const desktop = useSyncExternalStore(subscribeDesktopInspection, desktopInspectionSnapshot, serverInspectionSnapshot)
  const [query, setQuery] = useSearchParams()
  const filter = railFilters.find(option => option === query.get('filter')) ?? 'All'
  const samples = railSamples.filter(item => filter === 'All' || item.status === filter)
    .toSorted((a, b) => Number(b.status === 'Check required') - Number(a.status === 'Check required'))

  return <>
    <div className="page-heading">
      <div><h1>Apex Rail</h1><p>Inspect a fictional reefer alert before preparing a rail-team handover.</p></div>
      <StatusBadge status="Simulated telemetry" />
    </div>
    <p className="summary-context">Fixed fictional readings, with no live feed or freshness guarantee. Inspection changes this screen only.</p>
      <section className="panel rail-alerts" aria-label="Rail alerts">
        <div className="rail-alert-heading">
          <h2>Rail alerts · {samples.length}</h2>
          <div className="widget-filters" data-filter-active={filter !== 'All'} title={`Filter Rail alerts: ${filter}`}>
            <ListFilter className="rail-filter-icon" aria-hidden="true" />
            <WidgetSelect label="Filter Rail alerts" value={filter} onChange={value => {
              if (!railFilters.some(option => option === value)) return
              setActiveUnit(null)
              setQuery(previous => {
                const next = new URLSearchParams(previous)
                if (value === 'All') next.delete('filter')
                else next.set('filter', value)
                return next
              }, { replace: true })
            }}>{railFilters.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</WidgetSelect>
            <small className="rail-filter-focus-label" aria-hidden="true">Filter: {filter}</small>
          </div>
        </div>
        <div className="rail-alert-content">
          <p className="rail-filter-count" role="status">{samples.length} of {railSamples.length} sample alerts</p>
          <ul className="rail-unit-list">{samples.map(item => <RailAlert key={item.unit} sample={item} desktop={desktop} open={activeUnit === item.unit} onOpenChange={open => setActiveUnit(current => open ? item.unit : current === item.unit ? null : current)} />)}</ul>
          {!samples.length && <p className="empty">No sample alerts match this filter.</p>}
        </div>
      </section>
  </>
}

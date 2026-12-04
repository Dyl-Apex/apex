import { useId, useState } from 'react'
import { ChevronRight, FileText, TramFront, Truck } from 'lucide-react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { SelectItem } from '@/components/ui/select'
import { WidgetPanel, WidgetHeader, WidgetSelect as Select } from '@/components/widget-panel'
import type { Operations } from '@/operations/model'
import { selectOperationsSummary } from '@/operations/selectors'
import { operationalPriorities } from './priorities'

const priorityRank = { high: 0, medium: 1, low: 2 }

export function PriorityCenter({ state }: { state: Operations }) {
  const [priority, setPriority] = useState('All priorities')
  const [source, setSource] = useState('All types')
  const [sort, setSort] = useState('Priority')
  const [showAllPriorities, setShowAllPriorities] = useState(false)
  const priorityListId = useId()
  const { urgentIncidents: urgent } = selectOperationsSummary(state)
  const rows = [
    ...operationalPriorities(state).map(item => ({ ...item, icon: item.type === 'Shop' ? FileText : Truck })),
    { key: 'sample-rail', title: 'Rail hold', detail: 'Sample · Awaiting confirmation', tone: 'medium' as const, badge: 'Sample', path: '/rail', icon: TramFront, type: 'Rail' },
  ].filter(row => (priority === 'All priorities' || (priority === 'Urgent' ? row.tone === 'high' : row.tone !== 'high')) && (source === 'All types' || row.type === source))
  if (sort === 'Title') rows.sort((a, b) => a.title.localeCompare(b.title) || a.key.localeCompare(b.key))
  else rows.sort((a, b) => Number(a.key === 'sample-rail') - Number(b.key === 'sample-rail') || (priorityRank[a.tone] - priorityRank[b.tone]))
  const visiblePriorities = showAllPriorities ? rows : rows.slice(0, 3)
  return <WidgetPanel className="panel priority-widget" title="Priority Center" attentionSummary badge={`URGENT (${urgent.length})`}>
    <WidgetHeader title="Priority Center" />
    <p className="sample-context">Local priorities. Rail items are samples.</p>
    <div className="widget-filters">
      <Select label="Priority item type" value={source} onChange={value => { setSource(value); setShowAllPriorities(false) }}>
        <SelectItem value="All types">All types</SelectItem>
        <SelectItem value="Shop">Shop</SelectItem>
        <SelectItem value="Rail">Rail</SelectItem>
        <SelectItem value="OTR">OTR</SelectItem>
      </Select>
      <Select label="Priority item urgency" value={priority} onChange={value => { setPriority(value); setShowAllPriorities(false) }}>
        <SelectItem value="All priorities">All priorities</SelectItem>
        <SelectItem value="Urgent">Urgent</SelectItem>
        <SelectItem value="Standard">Standard</SelectItem>
      </Select>
      <Select label="Priority sort" value={sort} onChange={value => { setSort(value); setShowAllPriorities(false) }}>
        <SelectItem value="Priority">Sort: Priority</SelectItem>
        <SelectItem value="Title">Sort: Title</SelectItem>
      </Select>
    </div>
    <ul className="priority-rows" id={priorityListId}>{visiblePriorities.map(({ key, title, detail, badge, path, type, icon: Icon }) => <li key={key}>
        <Link className="priority-row-link" to={path} aria-label={`Open ${type === 'Shop' ? 'Shop work order' : type === 'Rail' ? 'Rail sample' : 'OTR incident'}: ${title}, ${badge}`}>
          <Icon className="priority-row-icon" aria-hidden="true" />
          <div className="record-copy">
            <strong>{title}</strong>
            <span>{detail}</span>
          </div>
          <StatusBadge status={badge} />
          <ChevronRight className="priority-row-arrow" aria-hidden="true" />
        </Link>
      </li>)}</ul>{rows.length > 3 && <div className="priority-list-footer">
      <span>{visiblePriorities.length} of {rows.length} items</span>
      <button className="priority-list-toggle" aria-expanded={showAllPriorities} aria-controls={priorityListId} onClick={() => setShowAllPriorities(value => !value)}>{showAllPriorities ? 'Show fewer' : `Show ${rows.length - 3} more`}</button>
    </div>}{!rows.length && <p className="empty">No matching priority items.</p>}</WidgetPanel>
}

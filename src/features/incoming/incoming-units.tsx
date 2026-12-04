import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/status-badge'
import { WidgetPanel, WidgetHeader, WidgetSelect as Select } from '@/components/widget-panel'
import { SelectItem } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { sampleSummary } from '@/data/demo'

const incoming = [
  { unit: 'TR-204', source: 'OTR', expected: '10:30 AM', path: '/otr', delayed: false },
  { unit: 'RF-118', source: 'Rail', expected: '11:45 AM', path: '/rail', delayed: false },
  { unit: 'TR-307', source: 'OTR', expected: '1:00 PM', path: '/otr', delayed: false },
  { unit: 'RF-225', source: 'Rail', expected: '2:30 PM', path: '/rail', delayed: true },
  { unit: 'TR-411', source: 'OTR', expected: '4:15 PM', path: '/otr', delayed: false },
]
export function IncomingUnits({ standalone = false }: { standalone?: boolean }) {
  const [source, setSource] = useState('All sources')
  const [sort, setSort] = useState('eta')
  const units = incoming.filter(item => source === 'All sources' || item.source === source)
  if (sort === 'unit') units.sort((a, b) => a.unit.localeCompare(b.unit))
  return <>{standalone && <div className="page-heading">
      <div>
        <h1>Incoming Units</h1>
        <p>Fixed sample arrivals, separate from the {sampleSummary.unitsInService} sample units in service. Source links open queues, not arrival records.</p>
      </div>
    </div>}<WidgetPanel className={`panel incoming-widget ${standalone ? 'standalone-incoming' : ''}`} title="Incoming Units" badge={`${incoming.length} samples`} collapsible={!standalone}>
      <WidgetHeader title="Incoming Units" />
      <p className="sample-context">Fixed sample arrivals · Unit links open source queues.</p>
      <div className="widget-filters">
        <Select label="Incoming source" value={source} onChange={setSource}>
          <SelectItem value="All sources">All sources</SelectItem>
          <SelectItem value="OTR">OTR</SelectItem>
          <SelectItem value="Rail">Rail</SelectItem>
        </Select>
        <Select label="Incoming sort" value={sort} onChange={setSort}>
          <SelectItem value="eta">Sort: ETA (Earliest)</SelectItem>
          <SelectItem value="unit">Sort: Unit</SelectItem>
        </Select>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Unit</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>ETA</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{units.map(item => <TableRow className={item.delayed ? 'delayed-row' : ''} key={item.unit}>
            <TableCell>
              <Link to={item.path}>{item.unit}</Link>
            </TableCell>
            <TableCell>{item.source}</TableCell>
            <TableCell>{item.expected}</TableCell>
            <TableCell>
              <StatusBadge status={item.delayed ? 'Delayed' : 'Expected'} />
            </TableCell>
          </TableRow>)}</TableBody>
      </Table>
      <Link className="incoming-more" to="/incoming">View all incoming units <ArrowRight />
      </Link>
    </WidgetPanel>
  </>
}

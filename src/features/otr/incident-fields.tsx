import { StatusBadge } from '@/components/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import type { IncidentInput } from '@/operations/model'

export function IncidentFields({ incident, onChange }: { incident?: IncidentInput; onChange?: (input: IncidentInput) => void }) {
  const values = incident ?? { unit: '', location: '', priority: 'Standard', notes: '' }
  return <>
    <div>
      <Label htmlFor="unit">Unit ID</Label>
      <Input id="unit" name="unit" required maxLength={32} placeholder="TRL-482"
        defaultValue={onChange ? undefined : incident?.unit} value={onChange ? values.unit : undefined}
        onChange={event => onChange?.({ ...values, unit: event.target.value })} />
    </div>
    <div>
      <Label htmlFor="location">Location</Label>
      <Input id="location" name="location" required maxLength={120} placeholder="Calgary, AB"
        defaultValue={onChange ? undefined : incident?.location} value={onChange ? values.location : undefined}
        onChange={event => onChange?.({ ...values, location: event.target.value })} />
    </div>
    <div>
      <Label htmlFor="priority">Priority</Label>
      <Select name="priority" defaultValue={onChange ? undefined : incident?.priority ?? 'Standard'} value={onChange ? values.priority : undefined}
        onValueChange={value => { if (value === 'Standard' || value === 'Urgent') onChange?.({ ...values, priority: value }) }}>
        <SelectTrigger className="w-full" id="priority"><SelectValue /></SelectTrigger>
        <SelectContent position="popper" align="start"><SelectGroup>
          <SelectItem value="Standard"><StatusBadge status="Standard" /></SelectItem>
          <SelectItem value="Urgent"><StatusBadge status="Urgent" /></SelectItem>
        </SelectGroup></SelectContent>
      </Select>
    </div>
    <div>
      <Label htmlFor="notes">Notes</Label>
      <textarea id="notes" name="notes" rows={4} maxLength={600}
        defaultValue={onChange ? undefined : incident?.notes} value={onChange ? values.notes : undefined}
        onChange={event => onChange?.({ ...values, notes: event.target.value })} />
    </div>
  </>
}

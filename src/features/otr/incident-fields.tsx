import { StatusBadge } from '@/components/status-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '@/components/ui/select'
import type { IncidentInput } from '@/operations/model'

export function IncidentFields({ incident }: { incident?: IncidentInput }) {
  return <>
    <div><Label htmlFor="unit">Unit ID</Label><Input id="unit" name="unit" required maxLength={32} defaultValue={incident?.unit} placeholder="TRL-482" /></div>
    <div><Label htmlFor="location">Location</Label><Input id="location" name="location" required maxLength={120} defaultValue={incident?.location} placeholder="Calgary, AB" /></div>
    <div><Label htmlFor="priority">Priority</Label><Select name="priority" defaultValue={incident?.priority ?? 'Standard'}><SelectTrigger className="w-full" id="priority"><SelectValue /></SelectTrigger><SelectContent position="popper" align="start"><SelectGroup><SelectItem value="Standard"><StatusBadge status="Standard" /></SelectItem><SelectItem value="Urgent"><StatusBadge status="Urgent" /></SelectItem></SelectGroup></SelectContent></Select></div>
    <div><Label htmlFor="notes">Notes</Label><textarea id="notes" name="notes" rows={4} maxLength={600} defaultValue={incident?.notes} /></div>
  </>
}

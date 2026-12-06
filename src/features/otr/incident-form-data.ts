import type { IncidentInput } from '@/operations/model'

export function readIncidentInput(form: HTMLFormElement): IncidentInput {
  const fields = new FormData(form)
  return { unit: String(fields.get('unit') ?? '').trim(), location: String(fields.get('location') ?? '').trim(), notes: String(fields.get('notes') ?? '').trim(), priority: fields.get('priority') === 'Urgent' ? 'Urgent' : 'Standard' }
}

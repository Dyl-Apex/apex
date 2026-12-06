import type { Incident, Operations, WorkOrder } from '@/operations/model'
import { isActiveIncident, isUnfinishedWorkOrder, selectOperationsSummary } from '@/operations/selectors'
import { createHandover } from './handover'

export type AssistantRecord = { id: string; unit: string; detail: string; status: string; path: string }
export type AssistantAnswer = { title: string; summary: string; records: AssistantRecord[]; total: number; supported: boolean }
export const suggestedQuestions = ['What needs attention?', 'Show unfinished Shop orders', 'Which incidents need a Shop handoff?', 'Give me an operations summary']

function incidentRecord(item: Incident): AssistantRecord {
  return { id: item.id, unit: item.unit, detail: `${item.location} · ${item.priority}`, status: item.status, path: `/otr/${item.id}` }
}
function orderRecord(order: WorkOrder, state: Operations): AssistantRecord {
  const source = state.incidents.find(item => item.id === order.incidentId)
  return { id: order.id, unit: source?.unit ?? 'Source unavailable', detail: `Shop follow-up · Source ${order.incidentId}`, status: order.status, path: `/shop/${order.id}` }
}

function answer(title: string, summary: string, records: AssistantRecord[] = []): AssistantAnswer {
  return { title, summary, records: records.slice(0, 20), total: records.length, supported: true }
}
const chronological = (a: { createdAt: string; id: string }, b: { createdAt: string; id: string }) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id)

export function askOperations(question: string, state: Operations): AssistantAnswer {
  const input = question.trim()
  const text = input.toLocaleLowerCase().replace(/[?!.]+$/, '')
  const unsupported = (): AssistantAnswer => ({
    title: 'Try a supported operational question',
    summary: 'I can summarise local operations, list urgent incidents or unfinished Shop orders, identify incidents without a Shop handoff, and find a unit, location or record reference. I cannot change records, dispatch providers, assess repair safety or query live services.',
    records: [], total: 0, supported: false,
  })
  if (!input || input.length > 200) return unsupported()
  // A small explicit intent grammar, not a language model. Never infer or execute mutations.
  if (/\b(create|edit|update|delete|transfer|dispatch|resolve|complete|cancel|reopen|close|change|assign|send|connect)\b/.test(text)) return unsupported()
  const lookup = /^(?:find|search(?: for)?|look up|lookup|where is|status of)\s+(.+)$/i.exec(input)
  const exactReference = state.incidents.some(item => item.id.toLocaleLowerCase() === text || item.unit.toLocaleLowerCase() === text) || state.workOrders.some(item => item.id.toLocaleLowerCase() === text)
  if (lookup || exactReference) {
    const term = (lookup?.[1] ?? input).replace(/[?]+$/, '').trim().toLocaleLowerCase()
    if (term.length < 2) return answer('Add a little more detail', 'Enter at least two characters of a unit, location or exact record reference.')
    const incidents = state.incidents.filter(item => `${item.id} ${item.unit} ${item.location}`.toLocaleLowerCase().includes(term)).sort(chronological)
    const matchedIncidents = new Set(incidents.map(item => item.id))
    const orders = state.workOrders.filter(item => item.id.toLocaleLowerCase().includes(term) || matchedIncidents.has(item.incidentId)).sort(chronological)
    const records = [...incidents.map(incidentRecord), ...orders.map(order => orderRecord(order, state))]
    return answer(records.length ? 'Matching local records' : 'No matching local records', records.length ? `${records.length} matching incident and work-order records. Review the linked source for details.` : `No unit, location or reference matches “${term}” in this browser. Try a shorter search.`, records)
  }
  const summary = selectOperationsSummary(state)
  if (/^(?:give me )?(?:an? )?(?:operations summary|summary|overview|how many(?: (?:active |urgent |unfinished |completed )?(?:records|incidents|orders|work orders|shop orders))?(?: (?:are there|do we have))?|counts|what is happening)$/.test(text)) {
    return answer('Operations summary', `${summary.activeIncidents.length} active incidents (${summary.urgentIncidents.length} urgent) out of ${state.incidents.length} incidents. ${summary.unfinishedWorkOrders.length} unfinished Shop orders and ${state.workOrders.length - summary.unfinishedWorkOrders.length} completed orders. Fixed dashboard baselines are excluded.`, [
      ...summary.urgentIncidents.toSorted(chronological).map(incidentRecord), ...summary.unfinishedWorkOrders.toSorted(chronological).map(order => orderRecord(order, state)),
    ])
  }
  if (/^(?:(?:show|list)(?: me)? )?(?:urgent(?: incidents)?|active urgent(?: incidents)?|what needs attention|what needs attention today)$/.test(text)) {
    const records = summary.urgentIncidents.toSorted(chronological).map(incidentRecord)
    return answer('Urgent roadside attention', `${records.length} active urgent incidents, oldest created first. Resolved incidents are excluded. No ETA or repair safety is inferred.`, records)
  }
  if (/^(?:(?:show|list)(?: me)? )?(?:unfinished shop orders|shop workload|shop queue|unfinished orders|open work orders)$/.test(text)) {
    const records = summary.unfinishedWorkOrders.toSorted(chronological).map(order => orderRecord(order, state))
    return answer('Unfinished Shop orders', `${records.length} queued or in-progress orders, oldest created first. Completed orders are excluded.`, records)
  }
  if (/^(?:which incidents need a shop handoff|(?:show |list )?(?:pending handoffs|incidents without (?:a )?shop (?:handoff|order)))$/.test(text)) {
    const linked = new Set(state.workOrders.map(order => order.incidentId))
    const records = state.incidents.filter(item => isActiveIncident(item) && !linked.has(item.id)).sort(chronological).map(incidentRecord)
    return answer('Incidents without a Shop handoff', `${records.length} active incidents have no linked work order. This is a review list, not a recommendation that every roadside incident needs Shop work. Open a source incident to decide.`, records)
  }
  if (/^(?:(?:show|list)(?: me)? )?(?:resolved incidents|completed shop orders|completed orders)$/.test(text)) {
    const orders = text.includes('orders')
    const records = orders ? state.workOrders.filter(item => !isUnfinishedWorkOrder(item)).sort(chronological).map(order => orderRecord(order, state)) : state.incidents.filter(item => !isActiveIncident(item)).sort(chronological).map(incidentRecord)
    return answer(orders ? 'Completed Shop orders' : 'Resolved incidents', `${records.length} matching records in their current status. No completion duration is available from starter data.`, records)
  }
  if (/^(?:shift handover|handover|(?:generate|prepare|give me)(?: a)?(?: shift)? handover)$/.test(text)) {
    const brief = createHandover(state)
    return answer('Shift handover', `${brief.activeCount} active incidents; ${brief.urgent.length} urgent. ${brief.orders.length} unfinished Shop orders; ${brief.completedCount} completed. Review urgent incidents and Shop follow-ups below, oldest first within each group.`, [
      ...brief.urgent.map(incidentRecord), ...brief.orders.map(order => orderRecord(order, state)),
    ])
  }
  return unsupported()
}

export function answerText(question: string, result: AssistantAnswer, generatedAt: string) {
  return [`Apex local operations · ${generatedAt}`, `Question: ${question}`, result.title, result.summary,
    ...result.records.map(record => `${record.unit} · ${record.id} · ${record.status} · ${record.detail}`),
    ...(result.total > result.records.length ? [`Showing ${result.records.length} of ${result.total} records. Review the queues for the full list.`] : []),
    'Local deterministic assistant. No live provider connected.',
  ].join('\n')
}

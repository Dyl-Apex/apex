import { describe, expect, it } from 'vitest'
import { demoOperations } from '@/data/demo'
import type { Operations } from '@/operations/model'
import { answerText, askOperations, suggestedQuestions } from './assistant'

describe('local operational assistant', () => {
  it('answers all suggested questions from real local records without mutating state', () => {
    const before = JSON.stringify(demoOperations)
    for (const prompt of suggestedQuestions) expect(askOperations(prompt, demoOperations).supported).toBe(true)
    const result = askOperations('Give me an operations summary', demoOperations)
    expect(result.summary).toContain('2 active incidents (1 urgent) out of 3 incidents')
    expect(result.summary).toContain('1 unfinished Shop orders and 0 completed')
    expect(JSON.stringify(demoOperations)).toBe(before)
  })
  it('excludes resolved urgent records and orders that already have handoffs', () => {
    const state: Operations = { ...demoOperations, incidents: demoOperations.incidents.map(item => ({ ...item, priority: 'Urgent' })) }
    expect(askOperations('What needs attention?', state).records.map(item => item.id)).toEqual(['OTR-1041', 'OTR-1042'])
    expect(askOperations('Which incidents need a Shop handoff?', state).records.map(item => item.id)).toEqual(['OTR-1041', 'OTR-1042'])
    expect(askOperations('Show unfinished Shop orders', state).records[0].path).toBe('/shop/WO-302')
  })
  it('finds multiple matching incidents and their orders with exact source links', () => {
    const result = askOperations('Find medicine hat', demoOperations)
    expect(result.records.map(item => item.path)).toEqual(['/otr/OTR-1040', '/shop/WO-302'])
    expect(askOperations('WO-302', demoOperations).records[0].id).toBe('WO-302')
    expect(askOperations('status of OTR-1042', demoOperations).records[0].status).toBe('Open')
    expect(askOperations('find nowhere', demoOperations).total).toBe(0)
    expect(askOperations('find a', demoOperations).title).toBe('Add a little more detail')
  })
  it('does not pretend to answer unsupported questions or perform writes', () => {
    for (const prompt of ['Dispatch OTR-1042', 'Transfer OTR-1042 to Shop', 'What is the weather?', 'Is this trailer safe?', 'Tell me about inventory', '', 'x'.repeat(201)]) {
      expect(askOperations(prompt, demoOperations).supported).toBe(false)
    }
  })
  it('supports handovers, completed records and honest empty results', () => {
    expect(askOperations('Prepare a shift handover', demoOperations).records.map(item => item.id)).toEqual(['OTR-1042', 'WO-302'])
    expect(askOperations('Show resolved incidents', demoOperations).records[0].id).toBe('OTR-1040')
    expect(askOperations('Show completed orders', demoOperations).records).toEqual([])
    expect(askOperations('What needs attention?', { incidents: [], workOrders: [], events: [] }).summary).toContain('0 active urgent incidents')
  })
  it('bounds long results and includes identity/time/scope when copying', () => {
    const state: Operations = { incidents: Array.from({ length: 25 }, (_, index) => ({ ...demoOperations.incidents[0], id: `OTR-${index}` })), workOrders: [], events: [] }
    const result = askOperations('urgent', state)
    expect(result.total).toBe(25)
    expect(result.records).toHaveLength(20)
    expect(answerText('urgent', result, '2026-12-06T00:00:00Z')).toContain('Showing 20 of 25')
    expect(answerText('urgent', result, '2026-12-06T00:00:00Z')).toContain('OTR-0')
  })
})

import { describe, expect, it } from 'vitest'
import { incidentOrigin } from './incident-creation'

describe('incident creation return context', () => {
  it('keeps a supported route and its queue query', () => {
    expect(incidentOrigin({ incidentOrigin: { path: '/otr?filter=urgent', openerId: 'new-incident-otr' } })).toEqual({ path: '/otr?filter=urgent', openerId: 'new-incident-otr' })
  })
  it('rejects malformed, external and recursive return routes', () => {
    for (const state of [null, {}, { incidentOrigin: null }, { incidentOrigin: { path: 3 } }, { incidentOrigin: { path: '//example.com' } }, { incidentOrigin: { path: '/otr/new' } }, { incidentOrigin: { path: '/activity#other' } }]) {
      expect(incidentOrigin(state)).toEqual({ path: '/otr' })
    }
  })
})

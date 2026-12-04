import { afterEach, describe, expect, it, vi } from 'vitest'
import { demoOperations } from './demo'
import { loadOperations, parseSnapshot, saveOperations, snapshotVersion, storageKey, StorageConflict } from './storage'

const event = { id: 'EVT-1', type: 'incident-created', recordId: 'OTR-1042', createdAt: '2026-12-05T00:00:00Z', description: 'Created a fictional incident.' }
const snapshot = () => ({ version: snapshotVersion, ...structuredClone(demoOperations), events: [event] })
const parse = (value: unknown) => parseSnapshot(JSON.stringify(value))

function browserStorage(initial: string | null = null) {
  const values = new Map<string, string>(initial === null ? [] : [[storageKey, initial]])
  const localStorage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value) }),
  }
  vi.stubGlobal('window', { localStorage })
  return { localStorage, values }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('snapshot validation and migration', () => {
  it('upgrades v1 without changing record identity or fabricating activity', () => {
    const { events: _events, ...records } = structuredClone(demoOperations)
    const legacy = { version: 1, incidents: records.incidents, workOrders: records.workOrders.map(({ status: _status, ...order }) => order) }
    const migrated = parse(legacy)
    expect(migrated.incidents).toEqual(records.incidents)
    expect(migrated.workOrders).toEqual(records.workOrders.map(order => ({ ...order, status: 'Queued' })))
    expect(migrated.events).toEqual([])
    expect(parse({ version: snapshotVersion, ...migrated })).toEqual(migrated)
  })

  it('preserves valid event order, exact references and user text as data', () => {
    const value = snapshot()
    value.events.push({ ...event, id: 'EVT-2', type: 'work-order-status', recordId: 'WO-302', createdAt: '2026-12-01T00:00:00Z', description: '<script>fictional text</script>' })
    expect(parse(value)).toEqual({ incidents: value.incidents, workOrders: value.workOrders, events: value.events })
  })

  it('rejects malformed JSON, unsupported versions and absent required fields', () => {
    expect(() => parseSnapshot('{')).toThrow()
    for (const value of [null, [], { ...snapshot(), version: 99 }, { ...snapshot(), version: '2' },
      { ...snapshot(), events: undefined }, { ...snapshot(), incidents: {} }, { ...snapshot(), workOrders: null }]) {
      expect(() => parse(value)).toThrow()
    }
  })

  it('rejects duplicate records, broken source links and more than one order per incident', () => {
    const value = snapshot()
    const order = value.workOrders[0]
    for (const invalid of [
      { ...value, incidents: [...value.incidents, value.incidents[0]] },
      { ...value, workOrders: [order, order] },
      { ...value, workOrders: [order, { ...order, id: 'WO-OTHER' }] },
      { ...value, workOrders: [{ ...order, incidentId: 'OTR-MISSING' }] },
      { ...value, workOrders: [{ ...order, status: 'Invented' }] },
      { ...value, incidents: [{ ...value.incidents[0], status: 'Invented' }] },
    ]) expect(() => parse(invalid)).toThrow()
  })

  it('rejects duplicate events, invalid event metadata and type-specific broken references', () => {
    const value = snapshot()
    expect(() => parse({ ...value, events: [event, event] })).toThrow()
    for (const invalid of [
      { ...event, type: 'unknown' }, { ...event, id: 'invalid/id' }, { ...event, createdAt: 'bad' },
      { ...event, description: '' }, { ...event, description: ' ' }, { ...event, description: 'x'.repeat(601) },
      { ...event, recordId: 'OTR-MISSING' }, { ...event, recordId: 'WO-302' },
      { ...event, type: 'work-order-status', recordId: 'OTR-1042' },
      { ...event, type: 'shop-transfer', recordId: 'OTR-1042' },
    ]) expect(() => parse({ ...value, events: [invalid] })).toThrow()
  })
})

describe('browser storage boundary', () => {
  it('loads independent starter state when no snapshot exists without writing automatically', () => {
    const { localStorage } = browserStorage()
    const loaded = loadOperations()
    expect(loaded).toEqual({ state: demoOperations, warning: '', raw: null })
    expect(loaded.state).not.toBe(demoOperations)
    loaded.state.incidents[0].unit = 'FICTIONAL-CHANGE'
    expect(loadOperations().state.incidents[0].unit).not.toBe('FICTIONAL-CHANGE')
    expect(localStorage.setItem).not.toHaveBeenCalled()
  })

  it('loads valid saved operations and retains the exact raw snapshot for conflict detection', () => {
    const raw = JSON.stringify(snapshot(), null, 2)
    browserStorage(raw)
    const loaded = loadOperations()
    expect(loaded.state).toEqual(parseSnapshot(raw))
    expect(loaded.raw).toBe(raw)
    expect(loaded.warning).toBe('')
  })

  it('returns usable starter records and warnings for absent, blocked or failing storage', () => {
    const blockedWindow = Object.defineProperty({}, 'localStorage', { get() { throw new Error('blocked') } })
    const failingStorage = { getItem() { throw new Error('read failure') } }
    for (const value of [{}, blockedWindow, { localStorage: failingStorage }]) {
      vi.stubGlobal('window', value)
      const loaded = loadOperations()
      expect(loaded.state).toEqual(demoOperations)
      expect(loaded.warning).toContain('could not be loaded')
      expect(loaded.warning).toContain('cannot survive reload')
      expect(loaded.raw).toBeNull()
    }
  })

  it('falls back for malformed or inconsistent saved records without silently replacing them', () => {
    for (const raw of ['{', JSON.stringify({ ...snapshot(), incidents: [] })]) {
      const { localStorage, values } = browserStorage(raw)
      const loaded = loadOperations()
      expect(loaded.state).toEqual(demoOperations)
      expect(loaded.warning).toContain('could not be loaded')
      expect(loaded.raw).toBe(raw)
      expect(values.get(storageKey)).toBe(raw)
      expect(localStorage.setItem).not.toHaveBeenCalled()
    }
  })

  it('saves the current schema only at the prototype key and returns its raw conflict token', () => {
    const { localStorage, values } = browserStorage()
    values.set('unrelated-app', 'keep')
    const raw = saveOperations(demoOperations, null)
    expect(JSON.parse(raw)).toEqual({ version: snapshotVersion, ...demoOperations })
    expect(localStorage.setItem).toHaveBeenCalledExactlyOnceWith(storageKey, raw)
    expect(values.get('unrelated-app')).toBe('keep')
    expect(parseSnapshot(raw)).toEqual(demoOperations)
  })

  it('propagates write failures and preserves the previous saved snapshot', () => {
    const original = JSON.stringify(snapshot())
    const { localStorage, values } = browserStorage(original)
    localStorage.setItem.mockImplementation(() => { throw new Error('quota exceeded') })
    expect(() => saveOperations(demoOperations, original)).toThrow('quota exceeded')
    expect(values.get(storageKey)).toBe(original)
  })

  it('rejects stale snapshot tokens before writing and preserves the other writer data', () => {
    const original = JSON.stringify(snapshot())
    const { localStorage, values } = browserStorage(original)
    for (const stale of [null, 'older snapshot']) expect(() => saveOperations(demoOperations, stale)).toThrow(StorageConflict)
    expect(localStorage.setItem).not.toHaveBeenCalled()
    expect(values.get(storageKey)).toBe(original)
    saveOperations(demoOperations, original)
    expect(localStorage.setItem).toHaveBeenCalledOnce()
  })
})

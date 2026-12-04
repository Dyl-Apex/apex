import { useEffect, useRef, useState } from 'react'
import { loadOperations, saveOperations, StorageConflict } from '@/data/storage'
import { demoOperations } from '@/data/demo'
import { operationsReducer } from '@/operations/model'
import type { Operation, Operations } from '@/operations/model'

export function useOperations() {
  const [snapshot, setSnapshot] = useState(loadOperations)
  const current = useRef(snapshot)
  const writer = useRef(false)
  const [access, setAccess] = useState(() => navigator.locks ? 'Opening the editing session…' : 'Read-only: this browser cannot coordinate tabs. Use a browser with Web Locks to edit safely.')
  useEffect(() => {
    let disposed = false
    let release: (() => void) | undefined
    if (!navigator.locks) return
    // StrictMode replays effects synchronously. Skip the disposed first request
    // before it can briefly acquire the lock and block the real editing session.
    void Promise.resolve().then(async () => {
      if (disposed) return
      await navigator.locks.request('apex-command-centre-writer', { ifAvailable: true }, async lock => {
        if (disposed) return
        if (!lock) {
          setAccess('Read-only: another tab is editing this demo. Close that tab, then reload here to edit the latest records.')
          return
        }
        const fresh = loadOperations()
        current.current = fresh
        setSnapshot(fresh)
        writer.current = true
        setAccess('')
        await new Promise<void>(resolve => { release = resolve })
        if (!disposed) writer.current = false
      })
    }).catch(() => {
      if (!disposed) setAccess('Read-only: the editing session could not be acquired. Reload to try again.')
    })
    return () => { disposed = true; writer.current = false; release?.() }
  }, [])
  function persist(state: Operations) {
    if (!writer.current) return false
    let warning = ''
    let raw = current.current.raw
    try {
      raw = saveOperations(state, raw)
    } catch (error) {
      if (error instanceof StorageConflict) {
        writer.current = false
        setAccess(error.message)
        return false
      }
      warning = 'Changes are available in this tab, but could not be saved for a reload.'
    }
    const next = { state, warning, raw }
    current.current = next
    setSnapshot(next)
    return true
  }
  function update(action: Operation) {
    const state = operationsReducer(current.current.state, action)
    return state !== current.current.state && persist(state)
  }
  function reset() { return persist(structuredClone(demoOperations)) }
  return { state: snapshot.state, warning: [access, snapshot.warning].filter(Boolean).join(' '), update, reset, canEdit: !access }
}

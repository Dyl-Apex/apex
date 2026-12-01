import { useRef, useState } from 'react'
import { loadOperations, saveOperations } from '@/data/storage'
import { operationsReducer } from '@/operations/model'
import type { Operation } from '@/operations/model'

export function useOperations() {
  const [snapshot, setSnapshot] = useState(loadOperations)
  const current = useRef(snapshot.state)

  function update(action: Operation) {
    const state = operationsReducer(current.current, action)
    if (state === current.current) return

    let warning = ''
    try {
      saveOperations(state)
    } catch {
      warning = 'Changes are available in this tab, but could not be saved for a reload.'
    }
    current.current = state
    setSnapshot({ state, warning })
  }

  return { ...snapshot, update }
}

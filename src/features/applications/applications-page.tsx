import type { Operations } from '@/operations/model'
import { ApplicationsPanel } from './applications-panel'

export function ApplicationsPage({ state }: { state: Operations }) {
  return <ApplicationsPanel state={state} />
}

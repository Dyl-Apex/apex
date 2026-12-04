import { Activity as ActivityIcon, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { OperationEvent, Operations } from '@/operations/model'
import { eventPath } from './event-history'

export function EventRow({ event, state, compact = false }: { event: OperationEvent; state: Operations; compact?: boolean }) {
  const path = eventPath(event, state)
  const description = <><strong>{event.description}</strong><span><time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time> · Local action</span></>
  return <li><ActivityIcon aria-hidden="true" />{path ? <Link to={path}>{description}</Link> : <div>{description}<span>Source record unavailable</span></div>}{compact && path && <ChevronRight aria-hidden="true" />}</li>
}

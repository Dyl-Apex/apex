import type { ComponentProps } from 'react'
import { Link, useLocation } from 'react-router'

// Public entry contract shared by Overview, Activity and the OTR queue.
export function NewIncidentLink({ id, ...props }: Omit<ComponentProps<typeof Link>, 'to' | 'state' | 'id'> & { id: string }) {
  const location = useLocation()
  return <Link {...props} id={id} data-incident-create="" to="/otr/new" state={{ incidentOrigin: { path: location.pathname + location.search, openerId: id } }} />
}

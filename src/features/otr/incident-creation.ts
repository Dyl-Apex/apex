export type IncidentOrigin = { path: string; openerId?: string }

// Creation links come from these screens; history state is still a runtime boundary.
export function incidentOrigin(state: unknown): IncidentOrigin {
  if (!state || typeof state !== 'object' || !('incidentOrigin' in state)) return { path: '/otr' }
  const origin = state.incidentOrigin
  if (!origin || typeof origin !== 'object' || !('path' in origin) || typeof origin.path !== 'string' ||
    !['/', '/otr', '/activity'].includes(origin.path.split('?')[0]) || origin.path.includes('#')) return { path: '/otr' }
  return {
    path: origin.path,
    openerId: 'openerId' in origin && typeof origin.openerId === 'string' && origin.openerId.startsWith('new-incident-') ? origin.openerId : undefined,
  }
}

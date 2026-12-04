import type { ComponentProps } from 'react'

// Adapted from Shadcn Studio badge-05 (Dot) and badge-09 (Small).
// https://github.com/shadcnstudio/shadcn-studio/tree/main/src/components/shadcn-studio/badge
// Upstream license and local adaptations: THIRD_PARTY_NOTICES.md.

const tones = new Map<string, string>([
  ['open', 'waiting'], ['queued', 'waiting'], ['delayed', 'waiting'], ['review', 'waiting'],
  ['dispatched', 'assigned'], ['expected', 'assigned'],
  ['in progress', 'active'],
  ['resolved', 'complete'], ['completed', 'complete'], ['sample ready', 'complete'],
  ['urgent', 'critical'], ['sample error', 'critical'],
  ['check required', 'warning'],
  ['rail hold', 'hold'],
])

type StatusBadgeProps = Omit<ComponentProps<'span'>, 'children'> & { status: string }

export function StatusBadge({ status, className = '', ...props }: StatusBadgeProps) {
  return <span {...props} className={`status-badge inline-flex w-fit max-w-full shrink-0 items-center justify-center gap-1 rounded-md px-1.5 py-px text-xs font-medium whitespace-normal ${className}`} data-slot="badge" data-status={status} data-tone={tones.get(status.trim().toLowerCase()) ?? 'neutral'}>
    <span className="status-badge-dot" aria-hidden="true" />{status}
  </span>
}

import type { ReactNode } from 'react'
import './record-details.css'

export function RecordMetadata({ reference, createdAt, referenceLabel, children }: { reference: string; createdAt: string; referenceLabel: string; children?: ReactNode }) {
  return <dl className="record-metadata-grid">
    <div><dt>Created</dt><dd><time dateTime={createdAt}>{new Date(createdAt).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    })}</time></dd></div>
    <div><dt>Record reference</dt><dd><code className="record-reference-preview">{reference.length > 22 ? `${reference.slice(0, 16)}…` : reference}</code>{reference.length > 22 && <details className="record-full-reference">
      <summary>{referenceLabel}</summary><code>{reference}</code>
    </details>}</dd></div>
    {children}
  </dl>
}

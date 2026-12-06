import { useRef, type ComponentProps, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { popupMotionClassName, popupOverlayMotionClassName } from '@/components/popup-motion'
import './incident-form-dialog.css'

type IncidentFormDialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description: string
  closeLabel: string
  initialFocus?: 'unit' | 'title'
  children: ReactNode
  onCloseAutoFocus: ComponentProps<typeof DialogContent>['onCloseAutoFocus']
}

export function IncidentFormDialog({ open, onClose, title, description, closeLabel, initialFocus = 'unit', children, onCloseAutoFocus }: IncidentFormDialogProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  return <Dialog open={open} onOpenChange={next => { if (!next) onClose() }}>
    <DialogContent className={`incident-form-dialog ${popupMotionClassName}`} overlayClassName={`incident-form-overlay ${popupOverlayMotionClassName}`} inert={!open} aria-hidden={!open || undefined}
      onOpenAutoFocus={event => {
        event.preventDefault()
        if (initialFocus === 'title') heading.current?.focus()
        else document.getElementById('unit')?.focus()
      }} onCloseAutoFocus={onCloseAutoFocus}>
      <div className="incident-form-dialog-heading">
        <DialogTitle ref={heading} tabIndex={-1}>{title}</DialogTitle>
        <Button type="button" variant="ghost" className="inline-link incident-form-close" onClick={onClose} aria-label={closeLabel}>Close</Button>
      </div>
      <DialogDescription className="incident-form-description">{description}</DialogDescription>
      {children}
    </DialogContent>
  </Dialog>
}

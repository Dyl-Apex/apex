import type { ComponentProps } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { cn } from 'cn'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description

// Local Radix-backed primitive, following the existing Sheet composition.
type DialogContentProps = ComponentProps<typeof DialogPrimitive.Content> & { overlayClassName?: string }

export function DialogContent({ children, className, overlayClassName, onEscapeKeyDown, ...props }: DialogContentProps) {
  return <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn('fixed inset-0 z-50 bg-black/60', overlayClassName)} />
    <DialogPrimitive.Content
      data-slot="dialog-content"
      onEscapeKeyDown={event => {
        if (event.target instanceof Element && event.target.closest('.apex-toast')) event.preventDefault()
        onEscapeKeyDown?.(event)
      }}
      className={cn('fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-popover text-popover-foreground', className)}
      {...props}
    >{children}</DialogPrimitive.Content>
  </DialogPrimitive.Portal>
}

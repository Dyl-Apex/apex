import { useEffect, useState, type ReactNode } from 'react'
import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { CircleCheck, Info, OctagonX, TriangleAlert, X } from 'lucide-react'
import { Button } from './button'
import { toast } from './toast-manager'
import './toast.css'

// Adapted from shadcn's Base UI Toast: manager, provider and stacked primitive composition.
export function Toaster({ children }: { children: ReactNode }) {
  const [container] = useState(() => document.createElement('div'))
  const [limit, setLimit] = useState(() => window.matchMedia('(max-height: 500px)').matches ? 1 : 3)
  useEffect(() => {
    // Keep notifications inside an active Radix focus scope so they remain
    // readable and dismissible without closing the user's form or drawer.
    const updateContainer = () => {
      const dialogs = document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"][data-state="open"], .sheet-content[data-state="open"]')
      const parent = Array.from(dialogs).at(-1) ?? document.body
      if (container.parentElement !== parent) {
        // Move the same host rather than remounting Toast.Root: the primitive
        // removes its notification when unmounted.
        parent.appendChild(container)
        container.removeAttribute('aria-hidden')
        container.removeAttribute('data-aria-hidden')
      }
    }
    const observer = new MutationObserver(updateContainer)
    const shortScreen = window.matchMedia('(max-height: 500px)')
    const updateLimit = () => setLimit(shortScreen.matches ? 1 : 3)
    shortScreen.addEventListener('change', updateLimit)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] })
    updateContainer()
    return () => { observer.disconnect(); shortScreen.removeEventListener('change', updateLimit); container.remove() }
  }, [container])
  return <ToastPrimitive.Provider toastManager={toast} timeout={5000} limit={limit}>
    {children}
    <ToastPrimitive.Portal container={container}>
      <ToastPrimitive.Viewport className="apex-toast-viewport" aria-label="Notifications">
        <ToastList />
      </ToastPrimitive.Viewport>
    </ToastPrimitive.Portal>
  </ToastPrimitive.Provider>
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()
  return toasts.map(item => {
    const Icon = item.type === 'success' ? CircleCheck : item.type === 'warning' ? TriangleAlert : item.type === 'error' ? OctagonX : Info
    return <ToastPrimitive.Root key={item.id} toast={item} className="apex-toast" data-slot="toast" data-type={item.type}>
      <ToastPrimitive.Content className="apex-toast-content">
        <Icon className="apex-toast-icon" aria-hidden="true" />
        <div className="apex-toast-message">
          <ToastPrimitive.Title className="apex-toast-title" />
          <ToastPrimitive.Description className="apex-toast-description" />
        </div>
        <ToastPrimitive.Close render={<Button type="button" variant="ghost" size="icon-sm" />} className="apex-toast-close" aria-label="Dismiss notification"><X aria-hidden="true" /></ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  })
}

import { useEffect } from 'react'
import { Toast } from '@base-ui/react/toast'

export function WorkspaceNotifications({ warning }: { warning: string }) {
  const { add, close } = Toast.useToastManager()
  useEffect(() => {
    const message = warning.replace('Opening the editing session…', '').trim()
    if (message) add({ id: 'workspace-warning', title: 'Workspace warning', description: message, type: 'warning', timeout: 0, priority: 'high' })
    else close('workspace-warning')
  }, [warning, add, close])
  useEffect(() => () => close('workspace-warning'), [close])
  return null
}

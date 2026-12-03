import { useEffect, useRef, useState, type ReactNode } from 'react'

// Keep stable ownership while CSS rebalances the visible cards into complete rows.
export function DashboardWidget({ children, adaptConnections = false }: { children: ReactNode; adaptConnections?: boolean }) {
  const slot = useRef<HTMLDivElement>(null)
  const [tall, setTall] = useState(false)
  useEffect(() => {
    const panel = slot.current?.firstElementChild
    if (!adaptConnections || !panel) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setTall(height >= 400 && height >= width * .85)
    })
    observer.observe(panel)
    return () => observer.disconnect()
  }, [adaptConnections])
  return <div className="dashboard-widget-slot" data-tall={tall} ref={slot}>{children}</div>
}

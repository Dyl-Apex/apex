import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/ui/controls.css'
import './workspace.css'
import './components/widget-panel.css'
import './features/applications/applications.css'
import './features/dashboard/dashboard.css'
import './features/dashboard/charts.css'
import './features/incoming/incoming.css'
import './features/activity/activity.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

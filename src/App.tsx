import { HashRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Shell } from '@/app/shell'
import { useOperations } from '@/app/use-operations'
import { Dashboard } from '@/features/dashboard/dashboard'
import { ActivityPage } from '@/features/activity/activity-page'
import { ApplicationsPage } from '@/features/applications/applications-page'
import { SettingsPage } from '@/features/settings/settings-page'
import { IncomingPage } from '@/features/incoming/incoming-page'
import { OtrQueue } from '@/features/otr/otr'
import { NewIncidentPage } from '@/features/otr/new-incident-page'
import { incidentOrigin } from '@/features/otr/incident-creation'
import { useDesktopIncidentForm } from '@/features/otr/use-desktop-incident-form'
import { IncidentDetailsPage } from '@/features/otr/incident-details-page'
import { Shop } from '@/features/shop/shop'
import { WorkOrderDetailsPage } from '@/features/shop/work-order-details-page'
import { ApexAi } from '@/features/simulated/simulated'
import { RailPage } from '@/features/rail/rail-page'
import { Toaster } from '@/components/ui/toast'
import { WorkspaceNotifications } from '@/app/workspace-notifications'

export default function App() {
  const operations = useOperations()
  return <Toaster><WorkspaceNotifications warning={operations.warning} /><HashRouter><WorkspaceRoutes {...operations} /></HashRouter></Toaster>
}

function WorkspaceRoutes({ state, update, warning, reset, canEdit }: ReturnType<typeof useOperations>) {
  const location = useLocation()
  const desktop = useDesktopIncidentForm()
  const creating = location.pathname === '/otr/new'
  const origin = incidentOrigin(location.state)
  const creation = creating ? <NewIncidentPage update={update} desktop={desktop} origin={origin} warning={warning} /> : undefined
  return (
      <Routes location={creating && desktop ? origin.path : location}>
        <Route element={<Shell routeOverlay={creation} />}>
          <Route index element={<Dashboard state={state} />} />
          <Route path="applications" element={<ApplicationsPage state={state} />} />
          <Route path="activity" element={<ActivityPage state={state} />} />
          <Route path="settings" element={<SettingsPage reset={reset} canEdit={canEdit} />} />
          <Route path="incoming" element={<IncomingPage />} />
          <Route path="otr" element={<OtrQueue state={state} />} />
          <Route path="otr/new" element={null} />
          <Route path="otr/:id" element={<IncidentDetailsPage state={state} update={update} warning={warning} />} />
          <Route path="shop" element={<Shop state={state} />} />
          <Route path="shop/:id" element={<WorkOrderDetailsPage state={state} update={update} />} />
          <Route path="rail" element={<RailPage />} />
          <Route path="ai" element={<ApexAi state={state} />} />
          <Route path="*" element={<><h1>Page unavailable</h1><Link className="inline-link" to="/">Back to Command Centre</Link></>} />
        </Route>
      </Routes>
  )
}

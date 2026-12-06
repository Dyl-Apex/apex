import { Toaster } from '@/components/ui/toast'
import { HashRouter, Link, Route, Routes } from 'react-router'
import { Shell } from '@/app/shell'
import { useOperations } from '@/app/use-operations'
import { Dashboard } from '@/features/dashboard/dashboard'
import { ActivityPage } from '@/features/activity/activity-page'
import { ApplicationsPage } from '@/features/applications/applications-page'
import { IncomingPage } from '@/features/incoming/incoming-page'
import { SettingsPage } from '@/features/settings/settings-page'
import { NewIncident, OtrQueue } from '@/features/otr/otr'
import { IncidentDetailsPage } from '@/features/otr/incident-details-page'
import { Shop } from '@/features/shop/shop'
import { WorkOrderDetailsPage } from '@/features/shop/work-order-details-page'
import { ApexAi } from '@/features/simulated/simulated'
import { RailPage } from '@/features/rail/rail-page'

export default function App() {
  const { state, update, warning, reset, canEdit } = useOperations()
  return (
    <Toaster><HashRouter>
      <Routes>
        <Route element={<Shell warning={warning} />}>
          <Route index element={<Dashboard state={state} />} />
          <Route path="applications" element={<ApplicationsPage state={state} />} />
          <Route path="activity" element={<ActivityPage state={state} />} />
          <Route path="settings" element={<SettingsPage reset={reset} canEdit={canEdit} />} />
          <Route path="incoming" element={<IncomingPage />} />
          <Route path="otr" element={<OtrQueue state={state} />} />
          <Route path="otr/new" element={<NewIncident update={update} />} />
          <Route path="otr/:id" element={<IncidentDetailsPage state={state} update={update} />} />
          <Route path="shop" element={<Shop state={state} />} />
          <Route path="shop/:id" element={<WorkOrderDetailsPage state={state} update={update} />} />
          <Route path="rail" element={<RailPage />} />
          <Route path="ai" element={<ApexAi state={state} />} />
          <Route path="*" element={<><h1>Page unavailable</h1><Link className="inline-link" to="/">Back to Command Centre</Link></>} />
        </Route>
      </Routes>
    </HashRouter></Toaster>
  )
}

import { HashRouter, Link, Route, Routes } from 'react-router'
import { Shell } from '@/app/shell'
import { useOperations } from '@/app/use-operations'
import { Activity, Applications, Dashboard, IncomingUnits, Settings } from '@/features/dashboard/dashboard'
import { IncidentDetails, NewIncident, OtrQueue } from '@/features/otr/otr'
import { Shop, WorkOrderDetails } from '@/features/shop/shop'
import { ApexAi, Rail } from '@/features/simulated/simulated'

export default function App() {
  const { state, update, warning, reset, canEdit } = useOperations()
  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell warning={warning} />}>
          <Route index element={<Dashboard state={state} />} />
          <Route path="applications" element={<Applications state={state} />} />
          <Route path="activity" element={<Activity state={state} />} />
          <Route path="settings" element={<Settings reset={reset} canEdit={canEdit} />} />
          <Route path="incoming" element={<IncomingUnits standalone />} />
          <Route path="otr" element={<OtrQueue state={state} />} />
          <Route path="otr/new" element={<NewIncident update={update} />} />
          <Route path="otr/:id" element={<IncidentDetails state={state} update={update} />} />
          <Route path="shop" element={<Shop state={state} />} />
          <Route path="shop/:id" element={<WorkOrderDetails state={state} update={update} />} />
          <Route path="rail" element={<Rail />} />
          <Route path="ai" element={<ApexAi state={state} />} />
          <Route path="*" element={<><h1>Page unavailable</h1><Link className="inline-link" to="/">Back to Command Centre</Link></>} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { SimulationProvider } from './context/SimulationProvider'

const Landing = lazy(() => import('./pages/Landing'))
const AppLayout = lazy(() => import('./components/layout/AppLayout'))
const AllocationProvider = lazy(() =>
  import('./context/AllocationProvider').then(({ AllocationProvider }) => ({ default: AllocationProvider })),
)
const Overview = lazy(() => import('./pages/Overview'))
const VillageInventory = lazy(() => import('./pages/VillageInventory'))
const RiskAssessment = lazy(() => import('./pages/RiskAssessment'))
const SmartAllocation = lazy(() => import('./pages/SmartAllocation'))
const SavedSimulations = lazy(() => import('./pages/SavedSimulations'))
const ActionPlans = lazy(() => import('./pages/ActionPlans'))
const Settings = lazy(() => import('./pages/Settings'))

export default function App() {
  return (
    <SimulationProvider>
      <BrowserRouter>
        <Suspense fallback={<p className="p-6 muted" role="status">Loading SnowLink…</p>}>
          <Routes>
            <Route index element={<Landing />} />
            <Route element={<AppLayout />}>
              <Route path="dashboard" element={<Overview />} />
              <Route path="inventory" element={<VillageInventory />} />
              <Route path="risk" element={<RiskAssessment />} />
              <Route path="simulations" element={<SavedSimulations />} />
              <Route element={<AllocationProvider><Outlet /></AllocationProvider>}>
                <Route path="allocation" element={<SmartAllocation />} />
                <Route path="plans" element={<ActionPlans />} />
              </Route>
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </SimulationProvider>
  )
}

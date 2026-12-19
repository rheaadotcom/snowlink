import { ClipboardList, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AllocationChart } from '../components/allocation/AllocationChart'
import { AllocationResults } from '../components/allocation/AllocationResults'
import { AllocationStats } from '../components/allocation/AllocationStats'
import { ScenarioForm } from '../components/allocation/ScenarioForm'
import { StrategyComparison } from '../components/allocation/StrategyComparison'
import { WarehouseSummary } from '../components/allocation/WarehouseSummary'
import { SaveSimulation } from '../components/simulations/SaveSimulation'
import { PageHeader } from '../components/ui/PageHeader'
import { useAllocation } from '../hooks/useAllocation'
import { downloadCsv } from '../services/allocationService'
import '../components/inventory/inventory.css'
import './planning.css'
import '../components/allocation/allocation.css'

export default function SmartAllocation() {
  const { run, comparisons } = useAllocation()

  return (
    <div className="stack allocation-workspace">
      <PageHeader
        title="Smart Allocation"
        description="Distribute limited resources where they are needed most."
        action={
          <div className="allocation-actions">
            <button className="btn" disabled={!run.rows.length} onClick={() => downloadCsv(run)}>
              <Download size={16} aria-hidden /> Export CSV
            </button>
            <Link className="btn review-action" to="/plans">
              <ClipboardList size={16} aria-hidden /> Review Plan
            </Link>
            <SaveSimulation scenario={run.scenario} />
          </div>
        }
      />
      <ScenarioForm />
      <AllocationStats run={run} />
      <AllocationChart run={run} />
      {run.rows.length > 0 && (
        <AllocationResults key={JSON.stringify(run.scenario)} run={run} />
      )}
      <StrategyComparison runs={comparisons} scenario={run.scenario} />
      <WarehouseSummary />
    </div>
  )
}

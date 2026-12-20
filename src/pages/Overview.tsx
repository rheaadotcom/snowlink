import { ScanLine } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { VillageTable } from '../components/inventory/VillageTable'
import { ResourceDemand } from '../components/charts/ResourceDemand'
import { PotentialCoverage } from '../components/charts/PotentialCoverage'
import { SummaryStats } from '../components/dashboard/SummaryStats'
import { PriorityAlerts } from '../components/dashboard/PriorityAlerts'
import { AllocationPreview } from '../components/dashboard/AllocationPreview'
import { useSimulation } from '../hooks/useSimulation'
import { allocation } from '../utils/calculations'
import '../components/dashboard/overview.css'

export default function Overview() {
  const { villages, warehouse, resource } = useSimulation()
  const result = allocation(villages, warehouse, resource)

  return (
    <div className="stack overview">
      <PageHeader
        title="Operations Overview"
        description="Check village shortages against the supplies in your warehouse."
        action={
          <Link to="/risk" className="btn primary">
            <ScanLine size={18} aria-hidden /> Run Risk Assessment
          </Link>
        }
      />
      <SummaryStats />
      <div className="overview-charts">
        <ResourceDemand />
        <PotentialCoverage result={result} />
      </div>
      <AllocationPreview result={result} />
      <VillageTable />
      <PriorityAlerts result={result} />
    </div>
  )
}

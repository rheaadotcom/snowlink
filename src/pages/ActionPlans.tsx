import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { PlanHistory, PlanSummary } from '../components/plans/PlanSummary'
import { Recommendations } from '../components/plans/Recommendations'
import { ShortageReview } from '../components/plans/ShortageReview'
import { useAllocation } from '../hooks/useAllocation'
import '../components/inventory/inventory.css'
import '../components/plans/plans.css'

export default function ActionPlans() {
  const { run, currentPlan, plans } = useAllocation()
  const [selectedId, setSelectedId] = useState('')
  const saved = plans.find(plan => plan.id === selectedId)
  const plan = saved ?? currentPlan
  const displayed = plan?.run ?? run

  return (
    <div className="stack action-plans">
      <PageHeader
        title="Action Plans"
        description="Review, save and approve proposed allocations for the simulation."
        action={<Link className="btn" to="/allocation">Smart Allocation <ArrowUpRight size={16} aria-hidden /></Link>}
      />
      <PlanHistory value={saved?.id ?? ''} onChange={setSelectedId} />
      <PlanSummary key={plan?.id ?? 'current'} run={displayed} plan={plan} />
      <Recommendations run={displayed} plan={plan} />
      <ShortageReview />
    </div>
  )
}


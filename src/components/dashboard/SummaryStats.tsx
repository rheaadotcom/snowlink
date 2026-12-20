import { MapPinned, TriangleAlert, Warehouse, Wheat, type LucideIcon } from 'lucide-react'
import { useSimulation } from '../../hooks/useSimulation'
import { allocation, overallRisk } from '../../utils/calculations'
import { fmt } from '../../utils/resources'

interface StatCardProps {
  title: string
  icon: LucideIcon
  tone: 'purple' | 'red' | 'amber' | 'olive'
  value: number
  unit?: string
  description: string
  total?: number
}

function StatCard({ title, icon: Icon, tone, value, unit, description, total }: StatCardProps) {
  return (
    <article className={`card overview-stat stat-${tone}`}>
      <h2>
        <span><Icon size={18} strokeWidth={1.85} aria-hidden /></span>
        {title}
      </h2>
      <p className="stat-number">
        {fmt(value)}{unit && <span> {unit}</span>}
        {!!total && <span> of {fmt(total)}</span>}
      </p>
      <p className="muted">{description}</p>
    </article>
  )
}

export function SummaryStats() {
  const { villages, warehouse } = useSimulation()
  const states = new Set(villages.map(v => v.state.toLowerCase())).size
  const critical = villages.filter(v => overallRisk(v) === 'Critical').length
  const food = allocation(villages, warehouse, 'food')
  const affected = food.priority.length

  return (
    <section aria-label="Scenario summary" className="overview-stats">
      <StatCard
        icon={MapPinned}
        tone="purple"
        title="Monitored Villages"
        value={villages.length}
        description={states ? `Across ${fmt(states)} ${states === 1 ? 'state' : 'states'}` : 'No villages added'}
      />
      <StatCard
        icon={TriangleAlert}
        tone={critical ? 'red' : 'olive'}
        title="Critical Villages"
        value={critical}
        total={villages.length}
        description={critical ? 'Urgent review needed' : 'No critical deficits'}
      />
      <StatCard
        icon={Wheat}
        tone={affected ? 'amber' : 'olive'}
        title="Expected Food Shortage"
        value={food.shortage}
        unit="kg"
        description={affected ? `${fmt(affected)} ${affected === 1 ? 'village needs' : 'villages need'} food` : 'No food shortage'}
      />
      <StatCard
        icon={Warehouse}
        tone="olive"
        title="Available Warehouse Food"
        value={food.stock}
        unit="kg"
        description={food.unmet ? `${fmt(food.unmet)} kg below need` : 'In central warehouse'}
      />
    </section>
  )
}

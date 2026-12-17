import { ArrowUpRight, CircleAlert, Warehouse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import type { AllocationResult } from '../../types'
import { assess } from '../../utils/calculations'
import { fmt, labels, units } from '../../utils/resources'

export function PriorityAlerts({ result }: { result: AllocationResult }) {
  const { resource } = useSimulation()
  const label = labels[resource].toLowerCase()
  const unit = units[resource]

  return (
    <section className="card priority-alerts">
      <h2>Priority Alerts</h2>
      {!result.priority.length && (
        <p className="muted">No projected {label} shortages in this simulation.</p>
      )}
      {result.unmet > 0 && (
        <Link to="/inventory">
          <Warehouse size={19} aria-hidden />
          <span>
            <strong>Central warehouse</strong> would need an additional {fmt(result.unmet)} {unit} of {label} to meet all shortages.
          </span>
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      )}
      {result.priority.map(village => {
        const { shortage } = assess(village, resource)
        return (
          <Link key={village.id} to={`/risk?village=${encodeURIComponent(village.id)}`}>
            <CircleAlert size={19} aria-hidden />
            <span><strong>{village.name}</strong> would be short of {fmt(shortage)} {unit} of {label} during {fmt(village.isolationDays)} {village.isolationDays === 1 ? 'day' : 'days'} of isolation.</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        )
      })}
    </section>
  )
}

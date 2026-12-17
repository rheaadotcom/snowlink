import { ArrowUpRight, ClipboardCheck, PackageSearch } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ResourceIcon } from '../components/inventory/StockFields'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { RiskIndicator } from '../components/ui/RiskIndicator'
import { useSimulation } from '../hooks/useSimulation'
import { plans } from '../utils/calculations'
import { duration, fmt, labels, units } from '../utils/resources'
import '../components/inventory/inventory.css'
import './planning.css'

export default function ActionPlans() {
  const { villages } = useSimulation()
  const review = plans(villages)
  return (
    <div className="stack">
      <PageHeader
        title="Action Plans"
        description="Review villages in order of their largest proportional shortage."
        action={<Link className="btn primary" to="/allocation"><PackageSearch size={16} />Check coverage</Link>}
      />
      <aside className="planning-note">
        <ClipboardCheck size={19} />
        <p><strong>Preliminary review.</strong> Quantities reflect simulated shortages before warehouse limits. No deliveries have been approved.</p>
      </aside>
      {review.map(({ village, risk, needs }) => (
        <article className="card planning-panel" key={village.id}>
          <div className="plan-heading">
            <div>
              <div className="plan-title">
                <h2>{village.name}</h2>
                <RiskIndicator risk={risk} />
              </div>
              <p className="muted">{village.state} · {fmt(village.population)} residents · {duration(village.isolationDays)} of isolation</p>
            </div>
            <Link className="planning-link" aria-label={`Review risk for ${village.name}`} to={`/risk?village=${encodeURIComponent(village.id)}`}>
              Review risk <ArrowUpRight size={15} />
            </Link>
          </div>
          <ul className="plan-review">
            {needs.map(({ resource, assessment }) => (
              <li key={resource}>
                <h3 className="stock-name"><ResourceIcon resource={resource} />{labels[resource]}</h3>
                <p>{fmt(assessment.available)} {units[resource]} available against {fmt(assessment.required)} {units[resource]} needed.</p>
                <span><small>Review quantity</small>{fmt(assessment.shortage)} {units[resource]}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {!review.length && (
        <div className="card">
          <EmptyState title={villages.length ? 'No shortages to review' : 'No villages yet'}
            description={villages.length ? 'Supplies cover the current isolation scenarios.' : 'Add a village to identify shortages.'}
            action={<Link className="btn" to="/inventory">Open Village Inventory</Link>} />
        </div>
      )}
    </div>
  )
}


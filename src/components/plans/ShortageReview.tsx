import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import { plans as preliminaryPlans } from '../../utils/calculations'
import { duration, fmt, labels, units } from '../../utils/resources'
import { ResourceIcon } from '../inventory/StockFields'
import { EmptyState } from '../ui/EmptyState'
import { RiskIndicator } from '../ui/RiskIndicator'

export function ShortageReview() {
  const { villages } = useSimulation()
  const review = preliminaryPlans(villages)
  return (
    <details className="card ap-review">
      <summary>
        <h2>All Resource Shortages</h2>
        <ChevronDown size={19} aria-hidden />
      </summary>
      <p className="muted">This preliminary review uses current village records before applying warehouse limits or scenario changes.</p>
      {review.map(({ village, risk, needs }) => (
        <article key={village.id}>
          <div className="ap-heading">
            <div>
              <div className="ap-village-name">
                <h3>{village.name}</h3>
                <RiskIndicator risk={risk} />
              </div>
              <p className="muted">{village.state} · {fmt(village.population)} residents · {duration(village.isolationDays)} of isolation</p>
            </div>
            <Link aria-label={`Review risk for ${village.name}`} to={`/risk?village=${encodeURIComponent(village.id)}`}>
              Review risk <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
          <ul>
            {needs.map(({ resource, assessment }) => (
              <li key={resource}>
                <span className="stock-name"><ResourceIcon resource={resource} />{labels[resource]}</span>
                <p>{fmt(assessment.available)} {units[resource]} available against {fmt(assessment.required)} {units[resource]} needed.</p>
                <span>Short by <strong>{fmt(assessment.shortage)} {units[resource]}</strong></span>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {!review.length && (
        <EmptyState title={villages.length ? 'No shortages to review' : 'No villages yet'}
          description={villages.length ? 'Supplies cover the current isolation scenarios.' : 'Add a village to identify shortages.'}
          action={<Link className="btn" to="/inventory">Open Village Inventory</Link>} />
      )}
    </details>
  )
}

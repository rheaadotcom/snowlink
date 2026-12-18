import { Link } from 'react-router-dom'
import type { AllocationRun, SavedPlan } from '../../types/allocation'
import { duration, fmt, labels, percent, units } from '../../utils/resources'
import { EmptyState } from '../ui/EmptyState'
import { RiskIndicator } from '../ui/RiskIndicator'
import { PlanStatus } from './PlanSummary'

export function Recommendations({ run, plan }: { run: AllocationRun, plan?: SavedPlan }) {
  const { rows, scenario: { resource }, assisted } = run
  const unit = units[resource]
  if (!rows.length) {
    return (
      <section className="card">
        <EmptyState
          title="No shortage to allocate"
          description={`No villages require additional ${labels[resource].toLowerCase()} in this scenario.`}
          action={<Link className="btn" to="/allocation">Change scenario</Link>}
        />
      </section>
    )
  }
  return (
    <section className="stack ap-recommendations" aria-labelledby="ap-list-title">
      <div className="ap-heading">
        <h2 id="ap-list-title">Village Recommendations</h2>
        <span className="muted">{assisted} of {rows.length} villages would receive supplies</span>
      </div>
      <ol className="ap-list">
        {rows.map(({ village, risk, priority, allocated, shortage, remaining, coverage, postDays, explanation }, index) => (
          <li className="card ap-village" key={village.id}>
            <div className="ap-heading">
              <div className="ap-place">
                <span className="ap-rank" aria-label={`Priority rank ${index + 1}`}>{index + 1}</span>
                <div>
                  <div className="ap-village-name"><h3>{village.name}</h3><RiskIndicator risk={risk} /></div>
                  <p className="muted">{village.state} · Priority score {fmt(priority.score)}/100</p>
                </div>
              </div>
              <PlanStatus plan={plan} />
            </div>
            <dl className="ap-quantities">
              <div><dt>Resource</dt><dd>{labels[resource]}</dd></div>
              <div><dt>Shortage</dt><dd>{fmt(shortage)} {unit}</dd></div>
              <div><dt>Recommended</dt><dd>{fmt(allocated)} {unit}</dd></div>
              <div><dt>Expected reduction</dt><dd>{percent(coverage)}</dd></div>
              <div><dt>Unmet demand</dt><dd>{fmt(remaining)} {unit}</dd></div>
              <div><dt>Stock after allocation</dt><dd>{duration(postDays)}</dd></div>
            </dl>
            <p className="ap-reason">{explanation}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

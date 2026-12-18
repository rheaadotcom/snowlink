import type { AllocationRow } from '../../types/allocation'
import { defaultPolicy } from '../../utils/priority'
import { duration, fmt, percent } from '../../utils/resources'

const factors = [
  ['severity', 'Shortage severity', 'Share of required stock missing'],
  ['urgency', 'Stock depletion urgency', `How much of the next ${defaultPolicy.urgencyDays} days is uncovered`],
  ['vulnerability', 'Vulnerability', 'Share of people identified as vulnerable'],
  ['isolation', 'Isolation duration', `Isolation days as a share of ${defaultPolicy.isolationDays}, capped at 100%`],
] as const

export function PriorityBreakdown({ row, unit }: { row: AllocationRow, unit: string }) {
  const { priority, explanation, days, daily, isolationDays, required, available } = row
  return (
    <div className="priority-breakdown">
      <h3>{row.village.name} · Priority score {fmt(priority.score)} / 100</h3>
      <p>{explanation}</p>
      <p>For {fmt(isolationDays)} {isolationDays === 1 ? 'day' : 'days'} of isolation at {fmt(daily)} {unit} per day,
        the village needs {fmt(required)} {unit}. It has {fmt(available)} {unit}, enough for {duration(days)}.</p>
      <dl>
        {factors.map(([key, name, description]) => (
          <div key={key}>
            <dt>{name}</dt>
            <dd>
              <b>{fmt(priority.contributions[key])} points</b>
              <span>{percent(priority.factors[key] * 100)} × {defaultPolicy.weights[key]} points</span>
              <span>{description}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="muted">These prototype weights have not been validated for emergency response. Scores use unrounded contributions.</p>
    </div>
  )
}

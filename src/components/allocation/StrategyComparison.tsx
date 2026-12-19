import { Check } from 'lucide-react'
import type { StrategyMetrics } from '../../types/api'
import type { Scenario, Strategy } from '../../types/allocation'
import { strategyLabels } from '../../utils/allocation'
import { fmt, labels, percent, units } from '../../utils/resources'

export function StrategyComparison({ runs, scenario }: { runs: StrategyMetrics[], scenario: Scenario }) {
  const { resource, target } = scenario
  const unit = units[resource]
  const notes: Record<Strategy, string> = {
    priority: 'Fills shortages in priority order. Lower-ranked villages may receive nothing.',
    proportional: 'Shares stock by shortage size. More villages can receive help, but urgent needs may stay unmet.',
    balanced: `Targets ${target}% for each village, sharing proportionally if stock falls short. Extra stock follows priority.`,
  }

  return (
    <section className="card comparison-panel">
      <h2>Strategy Comparison</h2>
      <p className="muted">Each strategy uses the same {fmt(scenario.stock)} {unit} of {labels[resource].toLowerCase()} and isolation periods.</p>
      <div className="strategy-grid">
        {runs.map(run => {
          const { strategy } = run.scenario
          const selected = scenario.strategy === strategy
          return (
            <article key={strategy} className={selected ? 'selected' : undefined}>
              <h3>
                {strategyLabels[strategy]}
                {selected && <span><Check size={13} aria-hidden />Selected</span>}
              </h3>
              <dl>
                <div><dt>Allocated</dt><dd>{fmt(run.allocated)} {unit}</dd></div>
                <div><dt>Remaining unmet demand</dt><dd>{fmt(run.remaining)} {unit}</dd></div>
                <div><dt>Villages assisted</dt><dd>{run.assisted}</dd></div>
                <div><dt>Villages fully covered</dt><dd>{run.fullyCovered}</dd></div>
                <div><dt>Critical villages assisted</dt><dd>{run.criticalAssisted}</dd></div>
                <div><dt>Minimum coverage</dt><dd>{percent(run.minimumCoverage)}</dd></div>
              </dl>
              <p>{notes[strategy]}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

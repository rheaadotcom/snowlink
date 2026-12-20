import { Check } from 'lucide-react'
import type { StrategyMetrics } from '../../types/api'
import type { Scenario, Strategy } from '../../types/allocation'
import { strategyLabels } from '../../utils/allocation'
import { fmt, labels, percent, units } from '../../utils/resources'

interface ComparisonProps {
  runs: StrategyMetrics[]
  scenario: Scenario
  villages: number
}

export function StrategyComparison({ runs, scenario, villages }: ComparisonProps) {
  const { resource, target } = scenario
  const unit = units[resource]
  const notes: Record<Strategy, string> = {
    priority: 'Fills shortages in priority order. Lower-ranked villages may receive nothing.',
    proportional: 'Shares stock by shortage size. More villages can receive help, but urgent needs may stay unmet.',
    balanced: `Targets ${target}% for each village, sharing proportionally if stock falls short. Extra stock follows priority.`,
  }

  return (
    <section className="card comparison-panel" id="comparison" tabIndex={-1}>
      <h2>Strategy Comparison</h2>
      <p className="muted">Each strategy uses the same {fmt(scenario.stock)} {unit} of {labels[resource].toLowerCase()} and isolation periods.</p>
      {villages > 0 && (
        <div className="allocation-key comparison-key">
          <span><i className="full-share" />Fully covered</span>
          <span><i className="partial-share" />Partly covered</span>
          <span><i className="no-share" />No allocation</span>
        </div>
      )}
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
              {villages > 0 && (
                <div className="comparison-chart">
                  <strong>{fmt(run.assisted)} <small>of {fmt(villages)} {villages === 1 ? 'village' : 'villages'} assisted</small></strong>
                  <div className="comparison-track" aria-hidden>
                    <span className="full-share" style={{ flexGrow: run.fullyCovered }} />
                    <span className="partial-share" style={{ flexGrow: run.assisted - run.fullyCovered }} />
                    <span className="no-share" style={{ flexGrow: villages - run.assisted }} />
                  </div>
                  <span className="sr-only">
                    {run.assisted - run.fullyCovered} partly covered, {villages - run.assisted} without an allocation.
                  </span>
                </div>
              )}
              <dl>
                <div><dt>Allocated</dt><dd>{fmt(run.allocated)} {unit}</dd></div>
                <div><dt>Remaining unmet demand</dt><dd>{fmt(run.remaining)} {unit}</dd></div>
                {!villages && <div><dt>Villages assisted</dt><dd>{run.assisted}</dd></div>}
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

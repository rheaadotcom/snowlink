import { useMemo, useState, type FormEvent } from 'react'
import { Boxes, RotateCcw, ScanLine } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { RiskIndicator } from '../components/ui/RiskIndicator'
import { useSimulation } from '../hooks/useSimulation'
import type { ResourceType, Village } from '../types'
import { analyzeRisk } from '../utils/analysis'
import { remoteApi } from '../services/api'
import { useEngine } from '../hooks/useEngine'
import { EngineStatus } from '../components/ui/EngineStatus'
import type { ResourceAssessment as ResourceResult } from '../types/api'
import { duration, fmt, labels, resources, units } from '../utils/resources'
import { ResourceIcon } from '../components/inventory/StockFields'
import '../components/inventory/inventory.css'
import './assessment.css'

function ResourceAssessment({ village, result, resource }: {
  village: Village
  result: ResourceResult
  resource: ResourceType
}) {
  const { explanation } = result
  const daily = village.dailyConsumption[resource]
  const unit = units[resource]

  return (
    <article className="card resource-assessment" data-risk={result.risk}>
      <header>
        <h2><ResourceIcon resource={resource} />{labels[resource]}</h2>
        <RiskIndicator risk={result.risk} />
      </header>
      <dl>
        <div><dt>Available</dt><dd>{fmt(result.available)} <small>{unit}</small></dd></div>
        <div><dt>Required</dt><dd>{fmt(result.required)} <small>{unit}</small></dd></div>
        <div><dt>Shortage</dt><dd>{fmt(result.shortage)} <small>{unit}</small></dd></div>
      </dl>
      {result.required > 0 && (
        <div className="value-track" aria-hidden>
          <span style={{ width: (1 - result.shortage / result.required) * 100 + '%' }} />
        </div>
      )}
      <div className="assessment-rate">
        <span>Daily use <strong>{fmt(daily)} {unit}</strong></span>
        <span>Stock left <strong>{duration(result.days)}</strong></span>
      </div>
      <p>{explanation}</p>
    </article>
  )
}

function Scenario({ village, villages, onSelect }: {
  village: Village
  villages: Village[]
  onSelect: (id: string) => void
}) {
  const [input, setInput] = useState(String(village.isolationDays))
  const [days, setDays] = useState(village.isolationDays)
  const [error, setError] = useState(false)
  const payload = useMemo(() => ({
    inventory: village.inventory, dailyConsumption: village.dailyConsumption, isolationDays: days,
  }), [village, days])
  const { data, state } = useEngine(payload, analyzeRisk, remoteApi?.risk)
  const pending = input === '' || Number(input) !== days

  function recalculate(event: FormEvent) {
    event.preventDefault()
    const value = Number(input)
    const invalid = !input || !Number.isInteger(value) || value < 0 || value > 1e9
    setError(invalid)
    if (!invalid) setDays(value)
  }

  function restore() {
    setDays(village.isolationDays)
    setInput(String(village.isolationDays))
    setError(false)
  }

  return (
    <>
      <section className="card scenario-controls" aria-label="Isolation scenario">
        <form onSubmit={recalculate} noValidate>
          <label>
            Village
            <select value={village.id} className="field" onChange={event => onSelect(event.target.value)}>
              {villages.map(item =>
                <option key={item.id} value={item.id}>{item.name}, {item.state}</option>
              )}
            </select>
          </label>
          <label>
            Expected isolation (days)
            <input
              className="field" type="number" min="0" max="1000000000" step="1" required
              inputMode="numeric" value={input}
              onChange={event => { setInput(event.target.value); setError(false) }}
              aria-invalid={error} aria-describedby={error ? 'days-error' : 'scenario-note'}
            />
          </label>
          <div>
            <button type="submit" className="btn primary" disabled={!pending}>
              <ScanLine size={17} aria-hidden />Recalculate
            </button>
            <button type="button" className="btn" onClick={restore}
              disabled={!pending && days === village.isolationDays}>
              <RotateCcw size={16} aria-hidden />Reset
            </button>
          </div>
        </form>
        {error && <p role="alert" id="days-error">Enter a whole number from 0 to 1,000,000,000 days.</p>}
        <p id="scenario-note">The saved duration is {duration(village.isolationDays)}. Changes here only affect this assessment.</p>
      </section>
      {data ? (
        <section aria-label="Assessment results" className="scenario-results">
          <header aria-live="polite" aria-atomic="true">
            <h2>{village.name} · {duration(days)} of isolation</h2>
            <p><EngineStatus state={state} /> Overall risk <RiskIndicator risk={data.overallRisk} /></p>
          </header>
          <div className="assessment-grid">
            {resources.map(resource =>
              <ResourceAssessment key={resource} resource={resource} village={village} result={data.resources[resource]} />
            )}
          </div>
          <p className="muted">
            Overall risk follows the most severe resource shortfall. These prototype rules cannot predict weather or road closures. <Link to="/settings">View risk thresholds</Link>
          </p>
        </section>
      ) : <EngineStatus state={state} />}
    </>
  )
}

export default function RiskAssessment() {
  const { villages } = useSimulation()
  const [params, setParams] = useSearchParams()
  const village = villages.find(item => item.id === params.get('village')) ?? villages[0]
  return (
    <div className="stack">
      <PageHeader
        title="Risk Assessment"
        description="Test how long a village can manage on its current supplies."
        action={<Link className="btn" to="/inventory"><Boxes size={17} aria-hidden />Village Inventory</Link>}
      />
      {village ? (
        <Scenario
          key={village.id} village={village} villages={villages}
          onSelect={id => setParams({ village: id }, { replace: true })}
        />
      ) : (
        <div className="card">
          <EmptyState title="No villages to assess" description="Add a village and its daily consumption to test an isolation scenario."
            action={<Link to="/inventory" className="btn primary">Open Village Inventory</Link>} />
        </div>
      )}
    </div>
  )
}

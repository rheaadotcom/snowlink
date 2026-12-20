import { ArrowDown, Play, RotateCcw, SlidersHorizontal, Warehouse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { EngineStatus } from '../ui/EngineStatus'
import { useAllocation } from '../../hooks/useAllocation'
import { useSimulation } from '../../hooks/useSimulation'
import type { ResourceType } from '../../types'
import type { Scenario, Strategy } from '../../types/allocation'
import { strategies, strategyLabels } from '../../utils/allocation'
import { fmt, labels, resources, units } from '../../utils/resources'

function draftFor({ resource, strategy, stock, isolationDays, target }: Scenario) {
  return {
    resource, strategy, stock: String(stock),
    days: String(isolationDays ?? ''), target: String(target),
  }
}

export function ScenarioForm() {
  const { warehouse } = useSimulation()
  const { run: { scenario }, engine, runScenario, resetScenario } = useAllocation()
  const [draft, setDraft] = useState(() => draftFor(scenario))
  const { resource, strategy, stock, days, target } = draft
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFor(scenario))
  const kits = resource === 'medicines'

  function reset() {
    setDraft(draftFor({
      resource: scenario.resource, stock: warehouse[scenario.resource],
      strategy: 'priority', isolationDays: null, target: 25,
    }))
    resetScenario()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const applied = {
      resource, strategy, stock: Number(stock), target: Number(target),
      isolationDays: days === '' ? null : Number(days),
    }
    setDraft(draftFor(applied))
    runScenario(applied)
  }

  return (
    <form className="card allocation-config" onSubmit={submit}>
      <div className="engine-heading">
        <h2><SlidersHorizontal size={18} aria-hidden /> Allocation Scenario</h2>
        <div className="scenario-tools">
          <a href="#comparison">Compare strategies <ArrowDown size={14} aria-hidden /></a>
          <EngineStatus state={engine} />
        </div>
      </div>
      <div className="scenario-fields">
        <label>
          Resource
          <select className="field" value={resource} onChange={event => {
            const selected = event.target.value as ResourceType
            setDraft({ ...draft, resource: selected, stock: String(warehouse[selected]) })
          }}>
            {resources.map(key => <option key={key} value={key}>{labels[key]}</option>)}
          </select>
        </label>
        <label>
          Warehouse stock
          <span>
            <input type="number" value={stock} className="field" min="0" max={1e9} step={kits ? 1 : 0.01}
              inputMode={kits ? 'numeric' : 'decimal'} required
              onChange={e => setDraft({ ...draft, stock: e.target.value })} />
            <span>{units[resource]}</span>
          </span>
        </label>
        <label>
          Allocation strategy
          <select className="field strategy-field" value={strategy} aria-describedby="strategy-description"
            onChange={e => setDraft({ ...draft, strategy: e.target.value as Strategy })}>
            {strategies.map(key => <option key={key} value={key}>{strategyLabels[key]}</option>)}
          </select>
        </label>
        <label>
          Balanced target
          <span>
            <input type="number" value={target} className="field" min="0" max="100" step="1" inputMode="numeric" required
              onChange={e => setDraft({ ...draft, target: e.target.value })} />
            <span>%</span>
          </span>
        </label>
        <label>
          Isolation days
          <input className="field" type="number" value={days} placeholder="Per village" min="0" max={1e9}
            step="1" inputMode="numeric" onChange={e => setDraft({ ...draft, days: e.target.value })} />
        </label>
      </div>
      <div className="scenario-context">
        <Warehouse size={15} aria-hidden />
        <p>
          <span id="strategy-description">{
            strategy === 'priority' ? 'Fill the highest-priority shortages first.'
              : strategy === 'proportional' ? 'Share stock in proportion to each shortage.'
                : 'Aim for the balanced target first, then use priority order.'
          }</span>
          Stored {labels[resource].toLowerCase()} stock <strong>{fmt(warehouse[resource])} {units[resource]}</strong>
          <span aria-hidden> · </span>Scenarios leave inventory unchanged.
        </p>
        {dirty && <p role="status">Run allocation to apply your changes.</p>}
      </div>
      <div className="allocation-actions">
        <button type="button" className="btn" onClick={reset}>
          <RotateCcw size={15} aria-hidden /> Reset Scenario
        </button>
        <button type="submit" className="btn primary">
          <Play size={15} aria-hidden /> Run Allocation
        </button>
      </div>
    </form>
  )
}

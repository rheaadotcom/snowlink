import { useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { EngineStatus } from '../components/ui/EngineStatus'
import { PageHeader } from '../components/ui/PageHeader'
import { AllocationContext } from '../hooks/useAllocation'
import { useEngine } from '../hooks/useEngine'
import { useSimulation } from '../hooks/useSimulation'
import { remoteApi } from '../services/api'
import { readPlans, restorePlan, sameScenario, writePlans, type PlanRecord } from '../services/planHistory'
import { compareStrategies, isScenario } from '../utils/allocation'
import { metrics } from '../utils/analysis'
import type { Simulation } from '../types'
import type { Scenario } from '../types/allocation'
import type { SimulationReport } from '../types/api'

function localAllocation({ villages, scenario }: Simulation & { scenario: Scenario }): SimulationReport {
  const runs = compareStrategies(villages, scenario)
  return {
    run: runs.find(item => item.scenario.strategy === scenario.strategy)!,
    comparisons: runs.map(metrics),
  }
}

export function AllocationProvider({ children }: { children: ReactNode }) {
  const { villages, warehouse, resource, setResource, notify, scenario: active, setScenario } = useSimulation()
  const [records, setRecords] = useState(readPlans)
  const data = useMemo(() => ({ villages, warehouse }), [villages, warehouse])
  const scenario = useMemo<Scenario>(() => active ?? {
    resource, stock: warehouse[resource], strategy: 'priority', target: 25, isolationDays: null,
  }, [active, resource, warehouse])
  const { pathname } = useLocation()
  const input = useMemo(() => ({ ...data, scenario }), [data, scenario])
  const response = useEngine(input, localAllocation, remoteApi?.allocation)
  const plans = useMemo(() => records.map(record => restorePlan(record, data)), [records, data])
  const currentPlan = plans.find(plan => !plan.stale && sameScenario(plan.run.scenario, scenario))

  if (!response.data) {
    return (
      <div className="stack">
        <PageHeader title={pathname === '/plans' ? 'Action Plans' : 'Smart Allocation'}
          description="Simulation only. Stored inventory remains unchanged." />
        <EngineStatus state={response.state} />
        {response.state.status === 'error' && active && (
          <div><button className="btn" onClick={() => setScenario(undefined)}>Reset Scenario</button></div>
        )}
      </div>
    )
  }
  const engine = response.state
  const { run, comparisons } = response.data

  function persist(next: PlanRecord[], message: string) {
    if (!writePlans(next)) return notify('Could not save the plan. Check your browser storage.')
    setRecords(next)
    notify(message)
  }

  function savePlan() {
    if (currentPlan || !run.allocated) return
    const record = {
      id: crypto.getRandomValues(new Uint32Array(4)).join('-'), savedAt: new Date().toISOString(), approvedAt: null,
      scenario: run.scenario, baseline: data,
    }
    // Phase 2 history stores inputs. Don't save a remote plan that would
    // turn into a different recommendation when reopened offline.
    if (engine.source !== 'browser') {
      const restored = restorePlan(record, data).run
      if (restored.rows.length !== run.rows.length || restored.rows.some((row, i) =>
        row.village.id !== run.rows[i].village.id || row.allocated !== run.rows[i].allocated
        || row.remaining !== run.rows[i].remaining || row.priority.score !== run.rows[i].priority.score)) {
        return notify('Allocation rules differ from this browser. Check the API version before saving.')
      }
    }
    persist([record, ...records], 'Simulation plan saved for review')
  }

  function approvePlan(id: string) {
    const plan = plans.find(item => item.id === id)
    if (!plan || plan.stale || plan.approvedAt || !plan.run.allocated) return
    const next = records.map(item => item.id === id ? { ...item, approvedAt: new Date().toISOString() } : item)
    persist(next, 'Plan approved for simulation. Inventory unchanged.')
  }

  return (
    <AllocationContext.Provider value={{
      run, comparisons, engine, plans, currentPlan, savePlan, approvePlan,
      runScenario: next => {
        if (!isScenario(next)) return notify('Check scenario values and try again.')
        setResource(next.resource)
        setScenario(next)
        if (engine.source === 'browser') notify('Allocation updated')
      },
      resetScenario: () => {
        setScenario(undefined)
        notify('Scenario reset to stored inventory')
      },
    }}>
      {children}
    </AllocationContext.Provider>
  )
}

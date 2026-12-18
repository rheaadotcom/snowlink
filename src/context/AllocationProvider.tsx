import { useMemo, useState, type ReactNode } from 'react'
import { AllocationContext } from '../hooks/useAllocation'
import { useSimulation } from '../hooks/useSimulation'
import { readPlans, restorePlan, sameScenario, writePlans, type PlanRecord } from '../services/planHistory'
import { compareStrategies, isScenario } from '../utils/allocation'
import type { Scenario } from '../types/allocation'

export function AllocationProvider({ children }: { children: ReactNode }) {
  const { villages, warehouse, resource, setResource, notify, scenario: active, setScenario } = useSimulation()
  const [records, setRecords] = useState(readPlans)
  const data = useMemo(() => ({ villages, warehouse }), [villages, warehouse])
  const scenario = useMemo<Scenario>(() => active ?? {
    resource, stock: warehouse[resource], strategy: 'priority', target: 25, isolationDays: null,
  }, [active, resource, warehouse])

  const comparisons = useMemo(() => compareStrategies(villages, scenario), [scenario, villages])
  const run = comparisons.find(item => item.scenario.strategy === scenario.strategy)!
  const plans = useMemo(() => records.map(record => restorePlan(record, data)), [records, data])
  const currentPlan = plans.find(plan => !plan.stale && sameScenario(plan.run.scenario, scenario))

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
      run, comparisons, plans, currentPlan, savePlan, approvePlan,
      runScenario: next => {
        if (!isScenario(next)) return notify('Check scenario values and try again.')
        setResource(next.resource)
        setScenario(next)
        notify('Allocation updated')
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

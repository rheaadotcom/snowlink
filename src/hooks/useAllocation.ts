import { createContext, useContext } from 'react'
import type { EngineState } from './useEngine'
import type { StrategyMetrics } from '../types/api'
import type { AllocationRun, SavedPlan, Scenario } from '../types/allocation'

export interface AllocationContextValue {
  run: AllocationRun
  comparisons: StrategyMetrics[]
  engine: Extract<EngineState, { status: 'ready' }>
  plans: SavedPlan[]
  currentPlan?: SavedPlan
  runScenario: (scenario: Scenario) => void
  resetScenario: () => void
  savePlan: () => void
  approvePlan: (id: string) => void
}

export const AllocationContext = createContext<AllocationContextValue | null>(null)

export function useAllocation() {
  const context = useContext(AllocationContext)
  if (!context) throw new Error('AllocationProvider is missing')
  return context
}

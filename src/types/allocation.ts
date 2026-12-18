import type { ResourceType, RiskAssessment, Village } from './index.ts'

export type Factors = Record<'severity' | 'urgency' | 'vulnerability' | 'isolation', number>

export interface PriorityPolicy {
  weights: Factors
  urgencyDays: number
  isolationDays: number
}

export interface Priority {
  factors: Factors
  contributions: Factors
  score: number
}

export type Strategy = 'priority' | 'proportional' | 'balanced'

export interface Scenario {
  resource: ResourceType
  stock: number
  strategy: Strategy
  /** Percentage of each shortfall targeted in the first balanced pass. */
  target: number
  /** Null keeps each village's individual duration. */
  isolationDays: number | null
}

export interface AllocationRow extends RiskAssessment {
  village: Village
  daily: number
  isolationDays: number
  priority: Priority
  allocated: number
  remaining: number
  postDays: number | null
  coverage: number | null
  explanation: string
}

export interface AllocationRun {
  scenario: Scenario
  /** Only villages with shortages, in priority order. */
  rows: AllocationRow[]
  shortage: number
  allocated: number
  remaining: number
  warehouseLeft: number
  coverage: number | null
  assisted: number
  fullyCovered: number
  criticalAssisted: number
  minimumCoverage: number | null
}

export interface SavedPlan {
  id: string
  run: AllocationRun
  savedAt: string
  approvedAt: string | null
  stale: boolean
}

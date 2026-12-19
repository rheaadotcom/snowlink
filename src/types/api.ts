import type { ResourceType, RiskAssessment, RiskLevel, Simulation, Village } from './index.ts'
import type { AllocationRun, Scenario } from './allocation.ts'

export const apiVersion = '1.0'
export const routes = {
  health: '/health',
  risk: '/api/risk/analyze',
  simulate: '/api/allocation/simulate',
  compare: '/api/allocation/compare',
  simulations: '/api/simulations',
} as const

export type RiskInput = Pick<Village, 'inventory' | 'dailyConsumption' | 'isolationDays'>
export type ResourceAssessment = RiskAssessment & { explanation: string }
export interface RiskReport {
  isolationDays: number
  overallRisk: RiskLevel
  resources: Record<ResourceType, ResourceAssessment>
}

export interface AllocationInput extends Simulation {
  scenario: Pick<Scenario, 'resource' | 'strategy'> & Partial<Omit<Scenario, 'resource' | 'strategy'>>
}
export type StrategyMetrics = Omit<AllocationRun, 'rows'>
export interface SimulationReport {
  run: AllocationRun
  comparisons: StrategyMetrics[]
}

export type ApiSource = 'aws-lambda' | 'local-api'
export interface ApiResult<T> {
  source: ApiSource
  synthetic: true
  apiVersion: typeof apiVersion
  data: T
}
export interface Health {
  app: 'SnowLink'
  status: 'ok'
  apiVersion: typeof apiVersion
  timestamp: string
  source: ApiSource
}
export type SnapshotStorage = 'dynamodb' | 'memory'
export interface SimulationReference {
  id: string
  source: ApiSource
  storage: SnapshotStorage
  createdAt: string
  expiresAt: number
  scenario: Scenario
}
export interface SavedSimulation {
  reference: SimulationReference
  run: AllocationRun
}

export const retentionSeconds = 7 * 24 * 60 * 60

export function isSimulationId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{32}$/.test(value)
}

export interface ApiError {
  error: { code: string; message: string }
}

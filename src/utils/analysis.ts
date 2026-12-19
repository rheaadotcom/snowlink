import type { AllocationInput, RiskInput, RiskReport, StrategyMetrics } from '../types/api.ts'
import type { AllocationRun, Scenario } from '../types/allocation.ts'
import { assess, overallRisk } from './calculations.ts'
import { percent, resources } from './resources.ts'

/** Both the browser and Lambda use the exact same scenario and risk rules. */
export function analyzeRisk(input: RiskInput): RiskReport {
  const details = {} as RiskReport['resources']
  for (const resource of resources) {
    const result = assess(input, resource)
    const explanation = !input.isolationDays ? 'No supplies are needed for a zero-day scenario.'
      : !input.dailyConsumption[resource] ? 'No demand is assumed with daily use set to zero.'
      : result.shortage ? percent(result.shortage / result.required * 100) + ' of the requirement is missing.'
      : 'Current stock covers the full isolation period.'
    details[resource] = { ...result, explanation }
  }
  return { isolationDays: input.isolationDays, overallRisk: overallRisk(input), resources: details }
}

export function scenarioFor({ scenario, warehouse }: AllocationInput): Scenario {
  return {
    resource: scenario.resource, strategy: scenario.strategy,
    stock: scenario.stock ?? warehouse[scenario.resource],
    target: scenario.target ?? 25,
    isolationDays: scenario.isolationDays ?? null,
  }
}

export function metrics(run: AllocationRun): StrategyMetrics {
  const { scenario, shortage, allocated, remaining, warehouseLeft, coverage, assisted,
    fullyCovered, criticalAssisted, minimumCoverage } = run
  return { scenario, shortage, allocated, remaining, warehouseLeft, coverage, assisted,
    fullyCovered, criticalAssisted, minimumCoverage }
}

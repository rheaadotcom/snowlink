import type { AllocationInput, ApiSource, Health } from '../../src/types/api.ts'
import { apiVersion } from '../../src/types/api.ts'
import { allocate, compareStrategies } from '../../src/utils/allocation.ts'
import { metrics, scenarioFor } from '../../src/utils/analysis.ts'

export { analyzeRisk } from '../../src/utils/analysis.ts'

export function health(source: ApiSource): Health {
  return { app: 'SnowLink', status: 'ok', apiVersion, timestamp: new Date().toISOString(), source }
}

export function simulate(input: AllocationInput) {
  return allocate(input.villages, scenarioFor(input))
}

export function compare(input: AllocationInput) {
  return compareStrategies(input.villages, scenarioFor(input)).map(metrics)
}

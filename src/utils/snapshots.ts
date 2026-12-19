import { isSimulationId, retentionSeconds, type SimulationReference } from '../types/api.ts'
import { isScenario } from './allocation.ts'

export function isReference(value: unknown): value is SimulationReference {
  if (!value || typeof value !== 'object') return false
  const { id, createdAt, expiresAt, scenario, storage, source } = value as SimulationReference
  const created = Date.parse(createdAt)
  return isSimulationId(id) && typeof createdAt === 'string' && Number.isFinite(created)
    && new Date(created).toISOString() === createdAt
    && expiresAt === Math.floor(created / 1000) + retentionSeconds
    && isScenario(scenario) && (scenario.isolationDays === null || scenario.isolationDays <= 365)
    && ((storage === 'dynamodb' && source === 'aws-lambda') || (storage === 'memory' && source === 'local-api'))
}

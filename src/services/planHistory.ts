import type { SavedPlan, Scenario } from '../types/allocation.ts'
import type { Simulation } from '../types/index.ts'
import { allocate, isScenario } from '../utils/allocation.ts'
import { validSimulation } from './simulation.ts'

// Bump the snapshot version if the scoring or distribution policy changes.
// Reconstruct results only from validated inputs. Never trust persisted totals.
const key = 'snowlink.plans.v1'

export interface PlanRecord {
  id: string
  scenario: Scenario
  baseline: Simulation
  savedAt: string
  approvedAt: string | null
}

function validTime(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function validRecord(value: unknown): value is PlanRecord {
  if (typeof value !== 'object' || value === null) return false
  const record = value as PlanRecord
  return typeof record.id === 'string' && record.id.length > 0
    && validTime(record.savedAt) && (record.approvedAt === null || validTime(record.approvedAt))
    && validSimulation(record.baseline) && isScenario(record.scenario)
}

export function readPlans(): PlanRecord[] {
  try {
    const result: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(result)) return []
    const valid = result.filter(validRecord)
    return new Set(valid.map(plan => plan.id)).size === valid.length ? valid : []
  } catch {
    return []
  }
}

export function writePlans(next: PlanRecord[]) {
  try {
    localStorage.setItem(key, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function restorePlan(record: PlanRecord, data: Simulation): SavedPlan {
  const { id, savedAt, approvedAt, baseline, scenario } = record
  return {
    id, savedAt, approvedAt,
    stale: JSON.stringify(baseline) !== JSON.stringify(data),
    run: allocate(baseline.villages, scenario),
  }
}

export function sameScenario(a: Scenario, b: Scenario) {
  return a.resource === b.resource && a.stock === b.stock && a.strategy === b.strategy
    && a.isolationDays === b.isolationDays && (a.strategy !== 'balanced' || a.target === b.target)
}

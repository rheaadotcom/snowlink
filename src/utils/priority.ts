import type { Village, RiskAssessment } from '../types/index.ts'
import type { Factors, PriorityPolicy, Priority } from '../types/allocation.ts'

// Prototype policy only. Use a separate depletion horizon so urgency isn't a
// duplicate of shortage severity for villages with different isolation periods.
export const defaultPolicy: PriorityPolicy = {
  weights: { severity: 40, urgency: 30, vulnerability: 20, isolation: 10 },
  urgencyDays: 7,
  isolationDays: 14,
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value))
}

export function scorePriority(
  village: Village, assessment: RiskAssessment, isolationDays: number,
  policy: PriorityPolicy = defaultPolicy,
): Priority {
  const { weights, urgencyDays, isolationDays: reference } = policy
  const values = Object.values(weights)
  if (![urgencyDays, reference].every(v => Number.isFinite(v) && v > 0)
    || !values.every(v => Number.isFinite(v) && v >= 0)
    || Math.abs(values.reduce((sum, v) => sum + v, 0) - 100) > 1e-9) {
    throw new RangeError('Use positive reference durations and non-negative weights totalling 100.')
  }

  const { required, shortage, days } = assessment
  const factors: Factors = {
    severity: required > 0 ? clamp(shortage / required) : 0,
    urgency: days === null ? 0 : clamp(1 - days / urgencyDays),
    vulnerability: village.population > 0 ? clamp(village.vulnerablePopulation / village.population) : 0,
    isolation: clamp(isolationDays / reference),
  }
  const contributions: Factors = {
    severity: weights.severity * factors.severity,
    urgency: weights.urgency * factors.urgency,
    vulnerability: weights.vulnerability * factors.vulnerability,
    isolation: weights.isolation * factors.isolation,
  }
  const total = Object.values(contributions).reduce((sum, points) => sum + points, 0)
  return { factors, contributions, score: Math.min(100, Number(total.toFixed(10))) }
}

interface Candidate {
  village: Village
  priority: Priority
}

export function comparePriority(a: Candidate, b: Candidate) {
  return b.priority.score - a.priority.score
    || b.priority.factors.urgency - a.priority.factors.urgency
    || (a.village.id < b.village.id ? -1 : a.village.id > b.village.id ? 1 : 0)
}

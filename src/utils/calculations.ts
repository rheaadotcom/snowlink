import type { RiskInput } from '../types/api.ts'
import type {
  ActionPlan, AllocationResult, ResourceType, RiskAssessment, RiskLevel, Village, Warehouse,
} from '../types/index.ts'
import { comparePriority, scorePriority } from './priority.ts'
import { resources } from './resources.ts'

// Prototype thresholds measure the fraction missing over the isolation period.
export const thresholds = { critical: 0.5, high: 0.25 }
export const riskOrder: RiskLevel[] = ['Critical', 'High', 'Moderate', 'Sufficient']

function level(shortage: number, required: number): RiskLevel {
  if (!shortage) return 'Sufficient'
  if (shortage / required >= thresholds.critical) return 'Critical'
  return shortage / required >= thresholds.high ? 'High' : 'Moderate'
}

// Match input precision so decimal arithmetic noise cannot create a false shortage.
const quantity = (value: number) => Math.round(value * 100) / 100

export function assess(village: RiskInput, resource: ResourceType, isolationDays = village.isolationDays): RiskAssessment {
  const available = village.inventory[resource]
  const daily = village.dailyConsumption[resource]
  const required = quantity(daily * isolationDays)
  const shortage = Math.max(0, quantity(required - available))
  return {
    available, required, shortage,
    days: daily === 0 ? null : available / daily,
    risk: level(shortage, required),
  }
}

export function overallRisk(village: RiskInput, daysOverride?: number): RiskLevel {
  const ranks = resources.map(resource => riskOrder.indexOf(assess(village, resource, daysOverride).risk))
  return riskOrder[Math.min(...ranks)]
}

function deficit({ shortage, required }: RiskAssessment) {
  return required ? shortage / required : 0
}

export function allocation(villages: Village[], warehouse: Warehouse, resource: ResourceType): AllocationResult {
  const stock = warehouse[resource]
  const needs = villages.map(village => {
    const assessment = assess(village, resource)
    return { village, assessment, priority: scorePriority(village, assessment, village.isolationDays) }
  }).filter(item => item.assessment.shortage > 0).sort(comparePriority)
  const shortage = quantity(needs.reduce((sum, item) => sum + item.assessment.shortage, 0))
  return {
    stock, shortage,
    coverage: shortage === 0 ? null : Math.min(stock, shortage) / shortage * 100,
    unmet: Math.max(0, quantity(shortage - stock)),
    priority: needs.map(item => item.village),
  }
}

// Rank on the worst relative deficit, never the sum of unlike resource quantities.
export function plans(villages: Village[]): ActionPlan[] {
  return villages.map(village => ({
    village, risk: overallRisk(village),
    needs: resources.map(resource => ({ resource, assessment: assess(village, resource) }))
      .filter(item => item.assessment.shortage > 0)
      .sort((a, b) => deficit(b.assessment) - deficit(a.assessment)),
  })).filter(plan => plan.needs.length > 0)
    .sort((a, b) => deficit(b.needs[0].assessment) - deficit(a.needs[0].assessment)
      || a.village.name.localeCompare(b.village.name))
}

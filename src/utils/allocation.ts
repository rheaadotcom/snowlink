import type { Village } from '../types/index.ts'
import type { AllocationRow, AllocationRun, Scenario, Strategy } from '../types/allocation.ts'
import { assess } from './calculations.ts'
import { comparePriority, defaultPolicy, scorePriority } from './priority.ts'
import { fmt, percent, resources, units } from './resources.ts'

export const strategies: Strategy[] = ['priority', 'proportional', 'balanced']
export const strategyLabels: Record<Strategy, string> = {
  priority: 'Priority First', proportional: 'Proportional Distribution', balanced: 'Balanced Relief',
}

export function isScenario(value: unknown): value is Scenario {
  if (!value || typeof value !== 'object') return false
  const { resource, strategy, stock, target, isolationDays } = value as Scenario
  return resources.includes(resource) && strategies.includes(strategy)
    && Number.isFinite(stock) && stock >= 0 && stock <= 1e9
    && (resource === 'medicines' ? Number.isInteger(stock) : Math.round(stock * 100) / 100 === stock)
    && Number.isInteger(target) && target >= 0 && target <= 100
    && (isolationDays === null || (Number.isInteger(isolationDays) && isolationDays >= 0 && isolationDays <= 1e9))
}

// Do all distribution in integer steps (0.01 kg/L or one kit). BigInt keeps
// products for quota comparisons exact even for large, valid warehouse inputs.
const cents = (amount: number) => BigInt(Math.round(amount * 100))
const sum = (values: bigint[]) => values.reduce((a, b) => a + b, 0n)
const min = (a: bigint, b: bigint) => a < b ? a : b

function priorityPass(stock: bigint, caps: bigint[]) {
  return caps.map(cap => {
    const amount = min(stock, cap)
    stock -= amount
    return amount
  })
}

// Capped largest remainder. A fractional kit need can carry weight but cannot
// accept a whole extra kit. Fix capped rows first, then rebase the remaining quotas.
function proportional(stock: bigint, caps: bigint[], weights: bigint[]) {
  const amounts = caps.map(() => 0n)
  let budget = min(stock, sum(caps))
  let active = caps.map((_, i) => i).filter(i => caps[i] > 0n)
  while (budget > 0n) {
    const total = sum(active.map(i => weights[i]))
    const capped = active.filter(i => budget * weights[i] >= caps[i] * total)
    if (capped.length) {
      for (const i of capped) {
        amounts[i] = caps[i]
        budget -= caps[i]
      }
      active = active.filter(i => amounts[i] === 0n)
      continue
    }
    const remainders = active.map(i => {
      const numerator = budget * weights[i]
      amounts[i] = numerator / total
      return { i, remainder: numerator % total }
    })
    // At most one extra step per active village. Equal remainders use priority order.
    const assigned = sum(active.map(i => amounts[i]))
    remainders.sort((a, b) => a.remainder === b.remainder ? a.i - b.i : a.remainder > b.remainder ? -1 : 1)
    for (const { i } of remainders.slice(0, Number(budget - assigned))) amounts[i]++
    break
  }
  return amounts
}

function distribute(scenario: Scenario, gaps: bigint[], step: bigint) {
  const stock = cents(scenario.stock) / step
  const caps = gaps.map(gap => gap / step)
  if (scenario.strategy === 'priority') return { amounts: priorityPass(stock, caps) }
  if (scenario.strategy === 'proportional') return { amounts: proportional(stock, caps, gaps) }

  // Round the target UP to the first usable step, capped by the actual deficit.
  const denominator = 100n * step
  const targets = gaps.map((gap, i) =>
    min(caps[i], (gap * BigInt(scenario.target) + denominator - 1n) / denominator))
  const minimum = sum(targets)
  if (minimum > stock) return { amounts: proportional(stock, targets, targets), constrained: true }
  const topUps = priorityPass(stock - minimum, caps.map((cap, i) => cap - targets[i]))
  return { amounts: targets.map((target, i) => target + topUps[i]), targets }
}

function explain(
  scenario: Scenario, rank: number, allocated: number, remaining: number, share: number,
  constrained?: boolean, initial?: number,
) {
  const { resource, stock, strategy, target } = scenario
  const unit = units[resource]
  const outcome = `Recommend ${fmt(allocated)} ${unit}, leaving ${fmt(remaining)} ${unit} unmet.`
  if (!stock) return 'The simulated warehouse has no stock. ' + outcome
  if (resource === 'medicines' && remaining > 0 && remaining < 1 && !allocated) {
    return 'The shortage is smaller than one whole kit. ' + outcome
  }
  const reason = strategy === 'priority'
    ? `Priority rank ${rank}. ${allocated ? 'Stock goes to the highest scores first.' : 'Higher-ranked villages use all available stock.'}`
    : strategy === 'proportional'
      ? `This village accounts for ${percent(share)} of the shortage. Shares are rounded to available units.`
      : constrained
        ? `Stock falls short of the ${target}% targets. Each village receives a proportional share of those targets, rounded to available units.`
        : `The ${target}% target provides ${fmt(initial ?? 0)} ${unit}. Extra stock follows priority order (rank ${rank}).`
  const fraction = resource === 'medicines' && remaining % 1 !== 0 ? ' Only whole kits can be assigned.' : ''
  return reason + ' ' + outcome + fraction
}

/** Pure and serializable. The caller supplies validated village inventories. */
export function allocate(villages: Village[], scenario: Scenario, policy = defaultPolicy): AllocationRun {
  if (!isScenario(scenario)) throw new RangeError('Invalid allocation scenario.')
  const { resource, stock } = scenario
  const step = resource === 'medicines' ? 100n : 1n
  const fromSteps = (amount: bigint) => Number(amount * step) / 100
  const eligible = villages.map(village => {
    const isolationDays = scenario.isolationDays ?? village.isolationDays
    const assessment = assess(village, resource, isolationDays)
    return {
      village, isolationDays, daily: village.dailyConsumption[resource], ...assessment,
      priority: scorePriority(village, assessment, isolationDays, policy),
    }
  }).filter(row => row.shortage > 0).sort(comparePriority)

  const gaps = eligible.map(row => cents(row.shortage))
  const total = sum(gaps)
  const shortage = Number(total) / 100
  const { amounts, constrained, targets } = distribute(scenario, gaps, step)
  const rows: AllocationRow[] = eligible.map((row, i) => {
    const allocated = fromSteps(amounts[i])
    const remaining = Number(gaps[i] - amounts[i] * step) / 100
    return {
      ...row, allocated, remaining,
      postDays: row.daily ? (row.available + allocated) / row.daily : null,
      coverage: allocated / row.shortage * 100,
      explanation: explain(scenario, i + 1, allocated, remaining, row.shortage / shortage * 100,
        constrained, targets && fromSteps(targets[i])),
    }
  })

  const assigned = sum(amounts) * step
  const allocated = Number(assigned) / 100
  const assisted = rows.filter(row => row.allocated > 0)
  return {
    scenario: { ...scenario }, rows, shortage, allocated, remaining: Number(total - assigned) / 100,
    warehouseLeft: Number(cents(stock) - assigned) / 100,
    coverage: shortage ? allocated / shortage * 100 : null,
    assisted: assisted.length,
    fullyCovered: rows.filter(row => row.remaining === 0).length,
    criticalAssisted: assisted.filter(row => row.risk === 'Critical').length,
    minimumCoverage: rows.length ? rows.reduce((low, row) => Math.min(low, row.coverage ?? 0), 100) : null,
  }
}

export function compareStrategies(villages: Village[], scenario: Scenario, policy = defaultPolicy) {
  return strategies.map(strategy => allocate(villages, { ...scenario, strategy }, policy))
}

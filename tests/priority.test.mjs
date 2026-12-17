import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultPolicy, scorePriority, comparePriority } from '../src/utils/priority.ts'
import { assess } from '../src/utils/calculations.ts'
import { demoVillages } from '../src/data/villages.ts'

const village = { ...demoVillages[0], population: 100, vulnerablePopulation: 25 }
const demand = { required: 10, shortage: 5, days: 3.5 }

test('priority exposes normalized factors and exact weighted contributions', () => {
  const result = scorePriority(village, demand, 7)
  assert.deepEqual(result.factors, { severity: 0.5, urgency: 0.5, vulnerability: 0.25, isolation: 0.5 })
  assert.deepEqual(result.contributions, { severity: 20, urgency: 15, vulnerability: 5, isolation: 5 })
  assert.equal(result.score, 45)
})

test('zero demand, population and consumption never create invalid scores', () => {
  const zero = { ...village, population: 0, dailyConsumption: { ...village.dailyConsumption, food: 0 } }
  assert.equal(scorePriority(zero, assess(zero, 'food', 0), 0).score, 0)
  const full = { ...village, vulnerablePopulation: 100 }
  assert.equal(scorePriority(full, { required: 10, shortage: 10, days: 0 }, 30).score, 100)
})

test('tunable reference days and weights are validated', () => {
  const policy = { ...defaultPolicy, isolationDays: 28,
    weights: { severity: 0, urgency: 0, vulnerability: 0, isolation: 100 } }
  assert.equal(scorePriority(village, demand, 7, policy).score, 25)
  assert.throws(() => scorePriority(village, demand, 7, { ...policy, urgencyDays: 0 }), RangeError)
  assert.throws(() => scorePriority(village, demand, 7, { ...policy, weights: { ...policy.weights, urgency: 1 } }), RangeError)
})

test('tie breaks prefer urgency and then stable ID independent of locale', () => {
  const item = (id, urgency) => ({ village: { id }, priority: { score: 10, factors: { urgency } } })
  const sorted = [item('a', .2), item('b', .8), item('Z', .8)].sort(comparePriority)
  assert.deepEqual(sorted.map(row => row.village.id), ['Z', 'b', 'a'])
})

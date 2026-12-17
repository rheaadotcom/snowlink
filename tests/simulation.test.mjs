import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, allocation, overallRisk, plans } from '../src/utils/calculations.ts'
import { isVillage, isInventory } from '../src/utils/validation.ts'
import { duration, percent } from '../src/utils/resources.ts'
import { demo, localSimulation } from '../src/services/simulation.ts'

const { warehouse, villages } = demo
const [mana] = villages
const withFood = food => ({ ...mana, inventory: { ...mana.inventory, food } })

test('isolation demand, duration and non-negative gaps', () => {
  assert.deepEqual(assess(mana, 'food'), {
    available: 1300, required: 3200, shortage: 1900, risk: 'Critical', days: 4.0625,
  })
  assert.equal(assess(mana, 'food', 2).shortage, 0)
  assert.equal(overallRisk(mana, 0), 'Sufficient')
  assert.equal(mana.isolationDays, 10)
})

test('relative deficit thresholds include the boundary', () => {
  for (const [stock, level] of [[1600, 'Critical'], [1601, 'High'], [2400, 'High'], [2401, 'Moderate'], [3200, 'Sufficient']]) {
    assert.equal(assess(withFood(stock), 'food').risk, level)
  }
  assert.equal(overallRisk(withFood(3200)), 'Critical') // Fuel is still critical.
})

test('zero consumption has no usage horizon or shortage', () => {
  const village = { ...mana, dailyConsumption: { ...mana.dailyConsumption, water: 0 } }
  const result = assess(village, 'water')
  assert.equal(result.days, null)
  assert.equal(duration(result.days), 'No usage')
  assert.equal(result.shortage, 0)
})

test('decimal daily use does not introduce phantom shortages', () => {
  const village = { ...withFood(0.3), dailyConsumption: { ...mana.dailyConsumption, food: 0.1 } }
  assert.equal(assess(village, 'food', 3).shortage, 0)
})

test('a village surplus does not offset another village’s deficit', () => {
  const a = allocation(villages, warehouse, 'food')
  assert.equal(a.shortage, 4600)
  assert.equal(a.unmet, 1200)
  assert.equal(percent(a.coverage), '73.9%')
  assert.deepEqual(a.priority.map(v => v.id), ['mana', 'chitkul', 'harsil', 'nako'])
  assert.equal(villages.filter(v => overallRisk(v) === 'Critical').length, 2)
})

test('coverage handles excess stock, zero stock and no demand', () => {
  const kits = allocation(villages, warehouse, 'medicines')
  assert.equal(kits.shortage, 39)
  assert.equal(kits.coverage, 100)
  assert.equal(kits.unmet, 0)
  assert.equal(allocation(villages, { ...warehouse, fuel: 0 }, 'fuel').coverage, 0)
  for (const data of [[], [withFood(3200)]]) {
    const a = allocation(data, warehouse, 'food')
    assert.equal(a.coverage, null)
    assert.equal(percent(a.coverage), 'No shortage')
    assert.deepEqual(a.priority, [])
  }
})

test('review plans rank by worst relative shortage and omit sufficient resources', () => {
  const actions = plans(villages)
  assert.deepEqual(actions.map(p => p.village.id), ['chitkul', 'mana', 'harsil', 'nako'])
  assert.equal(actions[0].needs[0].resource, 'medicines')
  assert.ok(actions.every(p => p.needs.every(n => n.assessment.shortage > 0)))
})

test('invalid village metrics and resource values are rejected', () => {
  assert.ok(villages.every(isVillage))
  for (const field of [{ population: 0 }, { name: ' ' }, { vulnerablePopulation: 801 }, { isolationDays: -1 }, { dailyConsumption: {} }]) {
    assert.equal(isVillage({ ...mana, ...field }), false)
  }
  for (const value of [-1, Infinity, NaN, '6', 1.234, null]) {
    assert.equal(isInventory({ ...warehouse, water: value }), false)
  }
  assert.equal(isInventory({ ...warehouse, medicines: 0.5 }), false)
})

test('storage preserves an empty list, recovers from corruption and reports blocked writes', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => raw,
    setItem: (_, next) => { raw = next },
  } })
  try {
    localSimulation.save({ warehouse, villages: [] })
    assert.deepEqual(localSimulation.load(), { data: { warehouse, villages: [] }, warning: '' })
    for (raw of ['{bad', '{}', JSON.stringify({ warehouse, villages: [mana, mana] })]) {
      assert.ok(localSimulation.load().warning)
      assert.equal(localSimulation.load().data, demo)
    }
    globalThis.localStorage.setItem = () => { throw Error('Blocked') }
    assert.ok(localSimulation.save(demo))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

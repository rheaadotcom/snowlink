import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allocate, compareStrategies, strategies } from '../src/utils/allocation.ts'
import { demo } from '../src/services/simulation.ts'

const scenario = (stock, overrides = {}) => ({
  stock, resource: 'food', isolationDays: null, strategy: 'priority', target: 25, ...overrides,
})

function village(id, daily, available = 0, resource = 'food') {
  const base = demo.villages[0]
  return {
    ...base, id, name: id, isolationDays: 1, vulnerablePopulation: 0,
    dailyConsumption: { ...base.dailyConsumption, [resource]: daily },
    inventory: { ...base.inventory, [resource]: available },
  }
}

const amounts = run => Object.fromEntries(run.rows.map(row => [row.village.id, row.allocated]))
const close = (actual, expected) => {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)
}

// A 20 kg critical shortage and an 80 kg high-risk shortage, in reverse priority order.
const pair = [village('A', 200, 120), village('Z', 20)]

test('priority first exhausts stock in score order and updates stock duration', () => {
  const run = allocate(pair, scenario(30))
  assert.deepEqual(run.rows.map(row => row.village.id), ['Z', 'A'])
  assert.deepEqual(amounts(run), { Z: 20, A: 10 })
  assert.deepEqual(run.rows.map(row => row.remaining), [0, 70])
  assert.deepEqual(run.rows.map(row => row.risk), ['Critical', 'High'])
  const row = run.rows[1]
  assert.equal(row.available, 120)
  assert.equal(row.daily, 200)
  assert.equal(row.isolationDays, 1)
  assert.equal(row.required, 200)
  assert.equal(row.days, 0.6)
  assert.equal(row.postDays, 0.65)
  assert.equal(row.coverage, 12.5)
  assert.deepEqual(amounts(allocate(pair, scenario(15))), { Z: 15, A: 0 })
})

test('equal scores break by depletion urgency, then stable village ID, regardless of input order', () => {
  // All score 57.5. Z and Y run out sooner than A.
  const inputs = [
    { ...village('Z', 1, 1.75), isolationDays: 7 },
    { ...village('A', 1, 3.5), isolationDays: 7, population: 8, vulnerablePopulation: 7 },
    { ...village('Y', 1, 1.75), isolationDays: 7 },
  ]
  const options = scenario(5.26)
  const run = allocate(inputs, options)
  assert.deepEqual(run.rows.map(row => row.village.id), ['Y', 'Z', 'A'])
  assert.deepEqual(amounts(run), { Y: 5.25, Z: 0.01, A: 0 })
  for (const row of run.rows) close(row.priority.score, 57.5)
  assert.deepEqual(allocate(inputs.toReversed(), options), run)
})

test('comparison uses identical scenarios and reports coverage and assistance by strategy', () => {
  const options = scenario(30, { strategy: 'balanced' })
  const runs = compareStrategies(pair, options)
  assert.deepEqual(runs.map(run => run.scenario.strategy).sort(), ['balanced', 'priority', 'proportional'])
  assert.deepEqual([...strategies].sort(), ['balanced', 'priority', 'proportional'])
  const expected = {
    priority: [{ Z: 20, A: 10 }, 1, 12.5],
    proportional: [{ Z: 6, A: 24 }, 0, 30],
    balanced: [{ Z: 10, A: 20 }, 0, 25],
  }
  for (const run of runs) {
    const { strategy } = run.scenario
    const [quantities, fullyCovered, minimum] = expected[strategy]
    assert.deepEqual(run, allocate(pair, { ...options, strategy }))
    assert.deepEqual(amounts(run), quantities)
    assert.equal(run.shortage, 100)
    assert.equal(run.allocated, 30)
    assert.equal(run.remaining, 70)
    assert.equal(run.warehouseLeft, 0)
    assert.equal(run.coverage, 30)
    assert.equal(run.assisted, 2)
    assert.equal(run.fullyCovered, fullyCovered)
    assert.equal(run.criticalAssisted, 1)
    assert.equal(run.minimumCoverage, minimum)
  }
})

test('zero warehouse stock keeps all shortages and leaves stock durations unchanged', () => {
  for (const run of compareStrategies(pair, scenario(0))) {
    assert.deepEqual(amounts(run), { A: 0, Z: 0 })
    assert.equal(run.remaining, 100)
    assert.equal(run.coverage, 0)
    assert.equal(run.assisted, 0)
    assert.equal(run.criticalAssisted, 0)
    assert.equal(run.minimumCoverage, 0)
    for (const row of run.rows) assert.equal(row.postDays, row.days)
  }
})

test('surplus stock stays in the warehouse and villages with no need are excluded', () => {
  const inputs = [...pair, village('unused', 0), village('sufficient', 100, 125)]
  for (const run of compareStrategies(inputs, scenario(125))) {
    assert.deepEqual(amounts(run), { A: 80, Z: 20 })
    assert.equal(run.allocated, 100)
    assert.equal(run.warehouseLeft, 25)
    assert.equal(run.remaining, 0)
    assert.equal(run.coverage, 100)
    assert.equal(run.minimumCoverage, 100)
    assert.equal(run.fullyCovered, 2)
  }
})

test('no shortage has no coverage percentage, including zero consumption and zero isolation', () => {
  for (const [sites, options] of [
    [[], scenario(20)],
    [[village('unused', 0), village('covered', 3, 3)], scenario(20)],
    [pair, scenario(20, { isolationDays: 0 })],
  ]) {
    for (const run of compareStrategies(sites, options)) {
      assert.deepEqual(run.rows, [])
      assert.equal(run.shortage, 0)
      assert.equal(run.allocated, 0)
      assert.equal(run.remaining, 0)
      assert.equal(run.warehouseLeft, 20)
      assert.equal(run.coverage, null)
      assert.equal(run.minimumCoverage, null)
    }
  }
})

test('proportional distribution gives spare hundredths to the largest remainder, then priority', () => {
  const options = scenario(0.01, { strategy: 'proportional' })
  assert.deepEqual(amounts(allocate(pair, options)), { A: 0.01, Z: 0 })
  const equalNeeds = [village('A', 100, 90), village('Z', 10)]
  assert.deepEqual(amounts(allocate(equalNeeds, options)), { A: 0, Z: 0.01 })
  const thirds = ['C', 'B', 'A'].map(id => village(id, 1))
  assert.deepEqual(amounts(allocate(thirds, { ...options, stock: 1 })), { A: 0.34, B: 0.33, C: 0.33 })
})

test('balanced relief honors custom targets, including both endpoints', () => {
  const run = target => allocate(pair, scenario(50, { strategy: 'balanced', target }))
  assert.deepEqual(amounts(run(0)), { Z: 20, A: 30 })
  assert.deepEqual(amounts(run(40)), { Z: 18, A: 32 })
  assert.deepEqual(amounts(run(50)), { Z: 10, A: 40 })
  assert.deepEqual(amounts(run(100)), { Z: 10, A: 40 })
})

test('constrained balanced relief distributes by rounded-up minimum quantities', () => {
  // Targets are 1 and 2 steps. Shortage-based proportions would instead give both steps to B.
  for (const [resource, step] of [['water', 0.01], ['medicines', 1]]) {
    const sites = [village('A', step, 0, resource), village('B', 5 * step, 0, resource)]
    const run = allocate(sites, scenario(2 * step, { resource, strategy: 'balanced' }))
    assert.deepEqual(amounts(run), { A: step, B: step })
  }
})

test('whole kits never exceed fractional needs, even with surplus warehouse kits', () => {
  const sites = [2.75, 1.25, 0.99].map((daily, i) => village(String(i), daily, 0, 'medicines'))
  for (const run of compareStrategies(sites, scenario(10, { resource: 'medicines' }))) {
    assert.deepEqual(amounts(run), { 0: 2, 1: 1, 2: 0 })
    assert.equal(run.allocated, 3)
    assert.equal(run.remaining, 1.99)
    assert.equal(run.warehouseLeft, 7)
    assert.equal(run.minimumCoverage, 0)
    assert.equal(run.fullyCovered, 0)
    close(run.coverage, 300 / 4.99)
  }
})

test('scenario overrides never mutate stored village data, warehouse stock or input options', () => {
  const stored = structuredClone(demo)
  const baseline = scenario(stored.warehouse.food)
  const original = allocate(stored.villages, baseline)
  const options = Object.freeze(scenario(123.45, { isolationDays: 20, strategy: 'balanced', target: 32 }))
  for (const run of compareStrategies(stored.villages, options)) {
    assert.equal(run.allocated, 123.45)
    assert.ok(run.shortage > original.shortage)
    for (const row of run.rows) {
      assert.equal(row.isolationDays, 20)
      assert.equal(row.required, row.daily * 20)
    }
  }
  assert.deepEqual(stored, demo)
  assert.deepEqual(allocate(stored.villages, baseline), original)
})

test('resource-specific shortages exclude unrelated units and surplus inventories', () => {
  const { villages, warehouse } = demo
  for (const [resource, expected] of [['food', 4600], ['water', 23200], ['medicines', 39], ['fuel', 1450]]) {
    const run = allocate(villages, scenario(warehouse[resource], { resource }))
    assert.equal(run.shortage, expected)
    for (const row of run.rows) {
      assert.equal(row.available, row.village.inventory[resource])
      assert.equal(row.daily, row.village.dailyConsumption[resource])
    }
  }
})

// Compute the oracle in integer hundredths, independently of the implementation.
const cents = value => Math.round(value * 100)

function checkInvariants(sites, run) {
  const { resource, stock, isolationDays, strategy, target } = run.scenario
  const unit = resource === 'medicines' ? 100 : 1
  const needs = new Map()
  let total = 0
  let allocatable = 0
  let minimumRequired = 0
  for (const site of sites) {
    const daily = site.dailyConsumption[resource]
    const days = isolationDays ?? site.isolationDays
    const shortage = cents(daily) * days - cents(site.inventory[resource])
    if (shortage <= 0) continue
    const cap = Math.floor(shortage / unit) * unit
    const minimum = Math.min(cap, Math.ceil(shortage * target / (100 * unit)) * unit)
    needs.set(site.id, { shortage, cap, minimum })
    total += shortage
    allocatable += cap
    minimumRequired += minimum
  }

  const expected = Math.min(allocatable, cents(stock))
  assert.equal(run.shortage, total / 100)
  assert.equal(run.allocated, expected / 100)
  assert.equal(run.remaining, (total - expected) / 100)
  assert.equal(run.warehouseLeft, (cents(stock) - expected) / 100)
  if (total > 0) close(run.coverage, expected * 100 / total)
  else assert.equal(run.coverage, null)

  let allocated = 0
  let lastScore = 100
  for (const row of run.rows) {
    const id = row.village.id
    assert.ok(needs.has(id), 'duplicate or ineligible row: ' + id)
    const { shortage, cap, minimum } = needs.get(id)
    needs.delete(id)
    const given = cents(row.allocated)
    assert.equal(row.shortage, shortage / 100)
    assert.ok(given >= 0 && given <= cap)
    assert.equal(row.allocated, given / 100)
    assert.equal(given % unit, 0)
    assert.equal(row.remaining, (shortage - given) / 100)
    close(row.coverage, given * 100 / shortage)
    close(row.postDays, (row.available + row.allocated) / row.daily)
    assert.ok(row.priority.score >= 0 && row.priority.score <= lastScore)
    assert.ok(row.explanation.trim())
    assert.doesNotMatch(row.explanation, /NaN|Infinity|undefined/)
    if (strategy === 'priority') assert.equal(given, Math.min(cap, expected - allocated))
    if (strategy === 'proportional' && unit === 1) {
      assert.ok(Math.abs(given - expected * shortage / total) < 1)
    }
    if (strategy === 'balanced' && expected >= minimumRequired) assert.ok(given >= minimum)
    allocated += given
    lastScore = row.priority.score
  }
  assert.equal(needs.size, 0, 'missing eligible villages')
  assert.equal(allocated, expected)
  const assisted = run.rows.filter(row => row.allocated > 0)
  assert.equal(run.assisted, assisted.length)
  assert.equal(run.fullyCovered, assisted.filter(row => row.remaining === 0).length)
  assert.equal(run.criticalAssisted, assisted.filter(row => row.risk === 'Critical').length)
  if (run.rows.length) close(run.minimumCoverage, Math.min(...run.rows.map(row => row.coverage)))
  else assert.equal(run.minimumCoverage, null)
}

test('300 seeded runs conserve stock, respect units and remain deterministic', () => {
  let seed = 0x51a0c
  function random(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(limit * seed / 2 ** 32)
  }
  for (const resource of ['food', 'water', 'medicines', 'fuel']) {
    const scale = resource === 'medicines' ? 1 : 100
    for (let i = 0; i < 25; i++) {
      const sites = Array.from({ length: 1 + random(12) }, (_, id) => ({
        ...village(String(id), random(1001) / 100, random(70 * scale) / scale, resource),
        isolationDays: random(22), population: 100, vulnerablePopulation: random(101),
      }))
      const options = scenario(random(180 * scale) / scale, {
        resource, target: random(101), isolationDays: i % 2 ? null : random(25),
      })
      for (const run of compareStrategies(sites, options)) {
        checkInvariants(sites, run)
        assert.deepEqual(allocate(sites, run.scenario), run)
        assert.deepEqual(allocate(sites.toReversed(), run.scenario), run)
      }
    }
  }
})

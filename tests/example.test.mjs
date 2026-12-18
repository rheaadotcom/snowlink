import test from 'node:test'
import assert from 'node:assert/strict'
import { demoVillages } from '../src/data/villages.ts'
import { compareStrategies } from '../src/utils/allocation.ts'

test('all strategies allocate the demo food supply and report a 1,200 kg residual', () => {
  const result = compareStrategies(demoVillages, {
    resource: 'food', strategy: 'priority', stock: 3400, isolationDays: null, target: 25,
  })
  for (const run of result) {
    assert.equal(run.shortage, 4600)
    assert.equal(run.allocated, 3400)
    assert.equal(run.remaining, 1200)
    assert.equal(run.warehouseLeft, 0)
    assert.deepEqual(run.rows.map(r => r.village.id), ['mana', 'chitkul', 'harsil', 'nako'])
  }
  assert.deepEqual(result.map(r => r.rows.map(row => row.allocated)), [
    [1900, 1500, 0, 0],
    [1404.35, 1182.61, 591.30, 221.74],
    [1900, 1225, 200, 75],
  ])
})

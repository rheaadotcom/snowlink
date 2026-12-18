import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demo } from '../src/services/simulation.ts'
import { readPlans, restorePlan, sameScenario, writePlans } from '../src/services/planHistory.ts'

const scenario = { strategy: 'balanced', target: 25, resource: 'food', stock: 500, isolationDays: 15 }
const snapshot = {
  id: 'test', scenario, baseline: demo, savedAt: '2026-12-17T12:00:00Z', approvedAt: null,
}

test('approval changes only review status and snapshots keep their original allocation', () => {
  const copy = structuredClone(demo)
  const plan = restorePlan(snapshot, demo)
  const approved = restorePlan({ ...snapshot, approvedAt: '2026-12-17T12:05:00Z' }, demo)
  assert.equal(approved.stale, false)
  assert.deepEqual(plan.run, approved.run)
  assert.deepEqual(demo, copy)
  const changed = restorePlan(snapshot, { ...demo, warehouse: { ...demo.warehouse, food: 0 } })
  assert.equal(changed.stale, true)
  assert.deepEqual(changed.run, plan.run)
  assert.equal(changed.run.allocated, 500)
  assert.equal(sameScenario(scenario, { ...scenario, target: 26 }), false)
})

test('saved history validates each snapshot and handles blocked storage', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw = '{invalid'
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => raw,
    setItem: (_, next) => { raw = next },
  } })
  try {
    assert.deepEqual(readPlans(), [])
    assert.ok(writePlans([snapshot, { ...snapshot, id: 'invalid', scenario: { ...scenario, stock: -5 } }]))
    assert.deepEqual(readPlans(), [snapshot])
    globalThis.localStorage.setItem = () => { throw Error('Blocked') }
    assert.equal(writePlans([snapshot]), false)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

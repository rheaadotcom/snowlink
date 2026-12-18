import test from 'node:test'
import assert from 'node:assert/strict'
import { demoVillages } from '../src/data/villages.ts'
import { allocate } from '../src/utils/allocation.ts'
import { allocationCsv } from '../src/services/allocationService.ts'

test('CSV quotes local input, protects formula-like names and includes scenario disclosure', () => {
  const village = { ...demoVillages[0], name: ' =1+1', state: 'A, "B"\nC' }
  const result = allocate([village], {
    resource: 'food', strategy: 'priority', stock: 50, target: 25, isolationDays: 10,
  })
  const csv = allocationCsv(result)
  assert.ok(csv.includes('"\' =1+1","A, ""B""\nC","Food","kg"'))
  assert.ok(csv.includes(',1900,50,1850,"Priority First",50,10,'))
  assert.ok(csv.includes(result.rows[0].explanation))
  assert.match(csv, /Simulation only/)
  assert.ok(csv.endsWith('\r\n'))
})

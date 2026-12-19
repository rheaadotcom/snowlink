import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb'
import { route } from '../src/router.ts'
import { dynamoRepository } from '../src/repository.ts'
import { memoryRepository } from '../src/memory.ts'
import { maxBytes } from '../src/http.ts'
import { demoVillages } from '../../src/data/villages.ts'
import { demoWarehouse } from '../../src/data/warehouse.ts'
import { isSimulationId, routes } from '../../src/types/api.ts'
import { allocate, strategies } from '../../src/utils/allocation.ts'
import { allocationCsv } from '../../src/services/allocationService.ts'
import { createApiClient } from '../../src/services/api.ts'
import { readHistory, remember } from '../../src/services/simulationHistory.ts'

const origin = 'https://demo.example'
const scenario = { resource: 'food', strategy: 'balanced', stock: 3300, target: 30, isolationDays: null }
const payload = { syntheticData: true, villages: demoVillages, warehouse: demoWarehouse, scenario }
const path = routes.simulations
const valid = 'a'.repeat(32)
const get = id => path + '/' + id

function event(method, url, data) {
  return {
    version: '2.0', requestContext: { http: { method }, stage: 'demo' }, rawPath: '/demo' + url,
    headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  }
}
function request(repository, method, url, data) {
  return route(event(method, url, data), { repository, source: 'aws-lambda', allowedOrigins: origin })
}
async function expectReply(promise, status) {
  const result = await promise
  assert.equal(result.statusCode, status)
  assert.equal(result.headers['access-control-allow-origin'], origin)
  assert.equal(result.headers['cache-control'], 'no-store')
  const body = JSON.parse(result.body)
  if (status >= 400) {
    assert.ok(body.error.code && body.error.message)
    assert.ok(!result.body.includes('private-marker') && !result.body.includes(valid))
    return body.error.code
  }
  assert.equal(body.source, 'aws-lambda')
  assert.equal(body.synthetic, true)
  return body.data
}

function fakeDynamo() {
  const items = new Map()
  const calls = []
  const repo = dynamoRepository('SnowLinkData', {
    async send(command, options) {
      calls.push(command)
      assert.ok(options.abortSignal)
      const { TableName, Item, Key } = command.input
      assert.equal(TableName, 'SnowLinkData')
      if (command instanceof PutCommand) {
        assert.equal(command.input.ConditionExpression, 'attribute_not_exists(id)')
        if (items.has(Item.id)) throw Object.assign(new Error('private-marker'), { name: 'ConditionalCheckFailedException' })
        items.set(Item.id, structuredClone(Item))
        return {}
      }
      assert.ok(command instanceof GetCommand)
      assert.equal(command.input.ConsistentRead, true)
      assert.deepEqual(Object.keys(Key), ['id'])
      return { Item: structuredClone(items.get(Key.id)) }
    },
  })
  return { repo, items, calls }
}

test('conditional Put, strong Get and historical CSV have authoritative parity across strategies', async () => {
  const { repo, items, calls } = fakeDynamo()
  for (const strategy of strategies) {
    const body = structuredClone({ ...payload, scenario: { ...scenario, strategy } })
    const expected = structuredClone(allocate(body.villages, body.scenario))
    const ref = await expectReply(request(repo, 'POST', path, body), 201)
    assert.ok(isSimulationId(ref.id))
    assert.equal(ref.storage, 'dynamodb')
    assert.equal(ref.expiresAt - Math.floor(Date.parse(ref.createdAt) / 1000), 604800)
    const item = items.get(ref.id)
    assert.equal(item.schemaVersion, 1)
    assert.equal(item.syntheticData, true)
    assert.equal(item.warehouseStock, body.scenario.stock)
    assert.equal(item.summaryMetrics.allocated, expected.allocated)
    assert.ok(item.allocationResults.every(row => !row.village))
    body.villages[0].inventory.food = 99999
    body.warehouse.food = 0
    const { reference, run } = await expectReply(request(repo, 'GET', get(ref.id)), 200)
    assert.deepEqual(reference, ref)
    assert.deepEqual(run, expected)
    assert.equal(allocationCsv(run), allocationCsv(expected))
  }
  assert.equal(items.size, 3)
  assert.equal(calls.length, 6)
})

test('village IDs created by the inventory editor remain valid in snapshots', async () => {
  const { repo } = fakeDynamo()
  const village = { ...demoVillages[0], id: '3012345678-3999999999-1234-1000000001' }
  const saved = await expectReply(request(repo, 'POST', path, { ...payload, villages: [village] }), 201)
  const { run } = await expectReply(request(repo, 'GET', get(saved.id)), 200)
  assert.deepEqual(run.rows[0].village, village)
})

test('conditional collisions are never overwritten or retried', async () => {
  const { repo, items, calls } = fakeDynamo()
  const saved = await expectReply(request(repo, 'POST', path, payload), 201)
  const original = structuredClone(items.get(saved.id))
  await assert.rejects(repo.put({ ...original, warehouseStock: 0 }), { status: 409, code: 'SNAPSHOT_CONFLICT' })
  assert.deepEqual(items.get(saved.id), original)
  assert.equal(calls.length, 2)
})

test('missing, expired, non-simulation and corrupt records return the same safe 404', async () => {
  const { repo, items } = fakeDynamo()
  await expectReply(request(repo, 'GET', get(valid)), 404)
  const ref = await expectReply(request(repo, 'POST', path, payload), 201)
  const item = items.get(ref.id)
  const now = Math.floor(Date.now() / 1000)
  for (const invalid of [
    { expiresAt: now, createdAt: new Date((now - 604800) * 1000).toISOString() },
    { expiresAt: ref.expiresAt + 1 }, { schemaVersion: 2 }, { id: valid },
    { entityType: 'Approval' }, { syntheticData: false }, { allocationResults: [{ villageIndex: 10000 }] },
    { validatedScenarioInputs: { note: 'private-marker' } }, { extra: 'x'.repeat(310 * 1024) },
  ]) {
    items.set(ref.id, { ...item, ...invalid })
    assert.equal(await expectReply(request(repo, 'GET', get(ref.id)), 404), 'SIMULATION_NOT_FOUND')
  }
})

test('invalid capabilities, public listing and mutation routes cannot reach the database', async () => {
  const { repo, calls } = fakeDynamo()
  for (const id of ['', 'short', valid + 'x', 'x'.repeat(31) + '.', '%2F', 'x'.repeat(31) + ' ']) {
    await expectReply(request(repo, 'GET', get(id)), 400)
  }
  for (const [method, url] of [['GET', path], ['DELETE', get(valid)], ['POST', get(valid)], ['PUT', path], ['PATCH', get(valid)]]) {
    await expectReply(request(repo, method, url), 405)
  }
  await expectReply(request(repo, 'GET', get(valid) + '/list'), 404)
  assert.equal(calls.length, 0)
})

test('tampered results, unconfirmed data, contact fields, invalid scenarios and oversized bodies fail before Put', async () => {
  const { repo, calls } = fakeDynamo()
  for (const change of [
    { syntheticData: false }, { syntheticData: undefined }, { allocationResults: [] }, { summaryMetrics: {} },
    { scenario: { ...scenario, stock: -1 } }, { scenario: { ...scenario, isolationDays: 366 } },
    { villages: Array(101).fill(demoVillages[0]) }, { villages: [{ ...demoVillages[0], name: 'name@example.org' }] },
    { villages: [{ ...demoVillages[0], phone: 'private-marker' }] }, { warehouse: { ...demoWarehouse, medicines: 0.2 } },
  ]) await expectReply(request(repo, 'POST', path, { ...payload, ...change }), 400)
  await expectReply(request(repo, 'POST', path, { note: 'x'.repeat(maxBytes) }), 413)
  assert.equal(calls.length, 0)
})

test('100 villages fit within the compact item budget and preserve whole kits', async () => {
  const { repo, items } = fakeDynamo()
  const villages = Array.from({ length: 100 }, (_, i) => ({ ...demoVillages[0], id: 'v-' + i, name: 'A'.repeat(80) }))
  const ref = await expectReply(request(repo, 'POST', path, { ...payload, villages,
    scenario: { resource: 'medicines', strategy: 'proportional', isolationDays: 365 } }), 201)
  assert.ok(Buffer.byteLength(JSON.stringify(items.get(ref.id))) < 300 * 1024)
  const data = await expectReply(request(repo, 'GET', get(ref.id)), 200)
  assert.equal(data.run.rows.length, 100)
  assert.ok(data.run.rows.every(row => Number.isInteger(row.allocated)))
})

test('missing table configuration leaves calculation endpoints usable', async () => {
  const repo = dynamoRepository('   ')
  assert.equal(repo, undefined)
  await expectReply(request(repo, 'POST', path, payload), 503)
  await expectReply(request(repo, 'GET', get(valid)), 503)
  const { villages, warehouse } = payload
  await expectReply(request(repo, 'POST', routes.simulate, { villages, warehouse, scenario }), 200)
})

for (const [name, status] of [['AccessDeniedException', 503], ['ThrottlingException', 429],
  ['ProvisionedThroughputExceededException', 429], ['ResourceNotFoundException', 503],
  ['TimeoutError', 504], ['AbortError', 504], ['InternalServerError', 503]]) {
  test('safe read and write errors without retries for ' + name, async () => {
    let calls = 0
    const repo = dynamoRepository('SnowLinkData', { async send() {
      calls++
      throw Object.assign(new Error('private-marker'), { name })
    } })
    await expectReply(request(repo, 'POST', path, payload), status)
    await expectReply(request(repo, 'GET', get(valid)), status)
    assert.equal(calls, 2)
  })
}

test('snapshot preflight is scoped to the method and exact origin, including a named stage', async () => {
  const options = { allowedOrigins: origin, source: 'aws-lambda' }
  for (const [url, method] of [[path, 'POST'], [get(valid), 'GET']]) {
    const req = event('OPTIONS', url)
    req.headers['access-control-request-method'] = method
    assert.equal((await route(req, options)).statusCode, 204)
    req.headers.Origin = 'https://other.example'
    assert.equal((await route(req, options)).statusCode, 403)
  }
})

test('explicit local test store, client receipt, lookup and reference-only history', async t => {
  const storage = new Map()
  t.after(() => { delete globalThis.localStorage })
  globalThis.localStorage = { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) }
  const repository = memoryRepository()
  let calls = 0
  const api = createApiClient('http://localhost:8787/demo', 5000, async (url, init) => {
    calls++
    const response = await route({
      ...event(init.method, path), rawPath: new URL(url).pathname, body: init.body,
    }, { repository, source: 'local-api', allowedOrigins: origin })
    return new Response(response.body, { status: response.statusCode })
  })
  const signal = new AbortController().signal
  await assert.rejects(api.openSimulation('../bad', signal), /32-character/)
  assert.equal(calls, 0)
  const ref = await api.saveSimulation(payload, signal)
  assert.equal(ref.storage, 'memory')
  assert.equal(ref.source, 'local-api')
  const data = await api.openSimulation(ref.id, signal)
  assert.deepEqual(data.run, allocate(payload.villages, scenario))
  assert.equal(calls, 2)
  const key = api.historyKey
  remember(key, { ...ref, extra: payload })
  remember(key, ref)
  assert.deepEqual(readHistory(key), [ref])
  assert.ok(!storage.get(key).includes('villages'))
  storage.set(key, 'broken')
  assert.deepEqual(readHistory(key), [])
  globalThis.localStorage.setItem = () => { throw Error() }
  assert.equal(remember(key, ref).remembered, false)
})

test('client rejects false cloud receipts and invalid historical results', async () => {
  const signal = new AbortController().signal
  const ref = await expectReply(request(fakeDynamo().repo, 'POST', path, payload), 201)
  const reply = (data, status) => createApiClient(origin, 1000,
    () => Response.json({ source: 'aws-lambda', synthetic: true, apiVersion: '1.0', data }, { status }))
  await assert.rejects(reply(ref, 200).saveSimulation(payload, signal), /incompatible/)
  await assert.rejects(reply({ ...ref, storage: 'memory' }, 201).saveSimulation(payload, signal), /incompatible/)
  await assert.rejects(reply({ reference: ref, run: {} }, 200).openSimulation(ref.id, signal), /incompatible/)
})

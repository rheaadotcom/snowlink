import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handler } from '../src/index.ts'
import { route } from '../src/router.ts'
import { maxBytes } from '../src/http.ts'
import { demoVillages } from '../../src/data/villages.ts'
import { demoWarehouse } from '../../src/data/warehouse.ts'
import { routes } from '../../src/types/api.ts'
import { allocate, compareStrategies, strategies } from '../../src/utils/allocation.ts'
import { analyzeRisk, metrics } from '../../src/utils/analysis.ts'
import { resources } from '../../src/utils/resources.ts'

const origin = 'https://relief.example'
const opts = { allowedOrigins: origin, source: 'local-api' }
const { inventory, dailyConsumption, isolationDays } = demoVillages[0]
const risk = { inventory, dailyConsumption, isolationDays }
const scenario = { strategy: 'balanced', resource: 'food', stock: 3400, target: 25, isolationDays: null }
const input = { villages: demoVillages, warehouse: demoWarehouse, scenario }

function event(rawPath, body, method = 'POST') {
  return {
    version: '2.0', rawPath, headers: { 'content-type': 'application/json; charset=UTF-8' },
    requestContext: { http: { method }, stage: '$default' },
    body: JSON.stringify(body), isBase64Encoded: false,
  }
}

function result(request) {
  const res = route(request, opts)
  assert.equal(res.statusCode, 200, res.body)
  const json = JSON.parse(res.body)
  assert.equal(json.synthetic, true)
  assert.equal(json.source, 'local-api')
  return json.data
}

function fails(request, status) {
  const res = route(request, opts)
  assert.equal(res.statusCode, status, res.body)
  const { error } = JSON.parse(res.body)
  assert.ok(error.code && error.message)
  assert.equal(res.body.includes('private-test-marker'), false)
  return res
}

test('Node handler returns a non-cached HTTP API v2 health response', async () => {
  const response = await handler(event(routes.health, undefined, 'GET'))
  assert.equal(response.statusCode, 200)
  assert.equal(response.headers['cache-control'], 'no-store')
  const data = JSON.parse(response.body)
  assert.equal(data.app, 'SnowLink')
  assert.equal(data.status, 'ok')
  assert.equal(data.apiVersion, '1.0')
  assert.equal(new Date(data.timestamp).toISOString(), data.timestamp)
})

test('critical food deficit has browser parity and explanations across all resources', () => {
  const data = result(event(routes.risk, risk))
  assert.deepEqual(data, analyzeRisk(risk))
  assert.equal(data.overallRisk, 'Critical')
  assert.equal(data.resources.food.required, 3200)
  assert.equal(data.resources.food.shortage, 1900)
  assert.equal(data.resources.food.days, 4.0625)
  assert.ok(resources.every(key => data.resources[key].explanation.length))
})

test('zero-day and zero consumption risk inputs are valid', () => {
  const data = result(event(routes.risk, { ...risk, isolationDays: 0, dailyConsumption: { ...dailyConsumption, food: 0 } }))
  assert.equal(data.overallRisk, 'Sufficient')
  assert.equal(data.resources.food.days, null)
})

test('API Gateway base64, header casing and named stage are accepted', () => {
  const request = event('/demo' + routes.risk, risk)
  request.requestContext.stage = 'demo'
  request.headers = { 'Content-Type': 'application/json' }
  request.body = Buffer.from(request.body).toString('base64')
  request.isBase64Encoded = true
  assert.deepEqual(result(request), analyzeRisk(risk))
})

test('warehouse default, explicit zero and surplus stock', () => {
  const request = stock => event(routes.simulate, { ...input, scenario: { resource: 'food', strategy: 'priority', stock } })
  assert.equal(result(request()).allocated, 3400)
  assert.equal(result(request(0)).allocated, 0)
  assert.equal(result(request(0)).remaining, 4600)
  const full = result(request(5000))
  assert.equal(full.coverage, 100)
  assert.equal(full.warehouseLeft, 400)
  assert.equal(full.fullyCovered, 4)
})

for (const strategy of strategies) {
  test(strategy + ' has deterministic browser parity for each resource and unchanged input', () => {
    for (const resource of resources) {
      const options = { ...scenario, strategy, resource, stock: 31, isolationDays: 18, target: 35 }
      const data = { ...input, scenario: options }
      const baseline = structuredClone(data)
      const first = result(event(routes.simulate, data))
      assert.deepEqual(first, result(event(routes.simulate, data)))
      assert.deepEqual(first, allocate(data.villages, options))
      assert.deepEqual(result(event(routes.compare, data)), compareStrategies(data.villages, options).map(metrics))
      assert.deepEqual(data, baseline)
      assert.ok(first.rows.every(row => row.allocated <= row.shortage))
      if (resource === 'medicines') assert.ok(first.rows.every(row => Number.isInteger(row.allocated)))
    }
  })
}

test('invalid values, unknown fields, duplicate IDs and application limits fail closed', () => {
  const village = input.villages[0]
  for (const bad of [
    null, [], 'private-test-marker', {}, { ...input, extra: true },
    { ...input, villages: [village, village] },
    { ...input, villages: Array.from({ length: 101 }, (_, i) => ({ ...village, id: String(i) })) },
    { ...input, villages: [{ ...village, vulnerablePopulation: village.population + 1 }] },
    { ...input, villages: [{ ...village, isolationDays: 366 }] },
    { ...input, villages: [{ ...village, name: 'x'.repeat(81) }] },
    { ...input, villages: [{ ...village, inventory: { ...inventory, bogus: true } }] },
    { ...input, warehouse: { ...input.warehouse, medicines: 2.5 } },
    { ...input, warehouse: { ...input.warehouse, water: -1 } },
    ...[{ stock: -1 }, { stock: null }, { target: 101 }, { target: '10' }, { isolationDays: 366 },
      { resource: 'unknown' }, { resource: 'medicines', stock: 0.5 }, { strategy: 'bogus' },
      { stock: 1.111 }, { dispatch: true }].map(change => ({ ...input, scenario: { ...scenario, ...change } })),
  ]) {
    for (const url of [routes.compare, routes.simulate]) fails(event(url, bad), 400)
  }
  for (const bad of [
    { ...risk, isolationDays: -1 }, { ...risk, isolationDays: 1.1 },
    { ...risk, dailyConsumption: { ...dailyConsumption, water: '2' } },
    { ...risk, inventory: { ...inventory, medicines: 0.1 } }, { ...risk, inventory: {} },
  ]) fails(event(routes.risk, bad), 400)
  const req = event(routes.risk, risk)
  fails({ ...req, body: req.body.replace('"isolationDays":10', '"isolationDays":1e400') }, 400)
  fails({ ...req, body: '{"__proto__":{"private-test-marker":1},' + req.body.slice(1) }, 400)
})

test('size limit measures decoded bytes and rejects malformed JSON, binary and content type', () => {
  const request = event(routes.risk, risk)
  fails({ ...request, body: '😀'.repeat(maxBytes / 4 + 1) }, 413)
  fails({ ...request, body: Buffer.alloc(maxBytes + 1).toString('base64'), isBase64Encoded: true }, 413)
  fails({ ...request, body: 'private-test-marker' }, 400)
  fails({ ...request, body: '' }, 400)
  fails({ ...request, body: '???', isBase64Encoded: true }, 400)
  fails({ ...request, body: '/w==', isBase64Encoded: true }, 400)
  fails({ ...request, headers: { 'content-type': 'text/plain' } }, 415)
})

test('route and method failures have structured status codes', () => {
  fails({}, 400)
  fails(event('/unknown'), 404)
  fails(event('/api/villages'), 404)
  assert.equal(fails(event(routes.health), 405).headers.allow, 'GET, OPTIONS')
  assert.equal(fails(event(routes.simulate, {}, 'DELETE'), 405).headers.allow, 'POST, OPTIONS')
})

test('CORS uses exact origins, per-route preflight and includes headers on validation errors', () => {
  const preflight = event(routes.risk, undefined, 'OPTIONS')
  preflight.headers = { origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' }
  const reply = route(preflight, opts)
  assert.equal(reply.statusCode, 204)
  assert.equal(reply.headers['access-control-allow-origin'], origin)
  assert.equal(reply.body, '')
  assert.equal(route(preflight, { ...opts, allowedOrigins: '*' }).statusCode, 403)
  const bad = event(routes.risk, {})
  bad.headers.Origin = origin
  assert.equal(fails(bad, 400).headers['access-control-allow-origin'], origin)
  preflight.headers['access-control-request-headers'] = 'authorization'
  fails(preflight, 403)
  bad.headers.Origin = origin + '.example.org'
  assert.equal(fails(bad, 403).headers['access-control-allow-origin'], undefined)
})

test('unexpected failures never expose exceptions', () => {
  const broken = { ...event(routes.risk, risk), get body() { throw Error('private-test-marker') } }
  fails(broken, 500)
})

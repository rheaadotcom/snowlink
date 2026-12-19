import { test } from 'node:test'
import assert from 'node:assert/strict'
import { route } from '../src/router.ts'
import { createApiClient } from '../../src/services/api.ts'
import { demoWarehouse } from '../../src/data/warehouse.ts'
import { demoVillages } from '../../src/data/villages.ts'
import { analyzeRisk, metrics } from '../../src/utils/analysis.ts'
import { allocate, compareStrategies } from '../../src/utils/allocation.ts'

const signal = new AbortController().signal
const { inventory, dailyConsumption, isolationDays } = demoVillages[0]
const riskInput = { inventory, dailyConsumption, isolationDays }
const scenario = { resource: 'medicines', strategy: 'proportional', stock: 35, target: 25, isolationDays: 18 }
const allocationInput = { villages: demoVillages, warehouse: demoWarehouse, scenario }

function gateway(url, options) {
  const event = {
    version: '2.0', rawPath: new URL(url).pathname, body: options.body,
    requestContext: { stage: 'demo', http: { method: options.method } }, headers: options.headers,
  }
  const reply = route(event, { source: 'local-api', allowedOrigins: '' })
  return new Response(reply.body, { status: reply.statusCode, headers: reply.headers })
}

test('central client consumes v2 handler results through a stage URL and reports actual source', async () => {
  const paths = []
  const client = createApiClient('https://example.org/demo/', 1000, (url, init) => {
    paths.push(new URL(url).pathname)
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    return gateway(url, init)
  })
  assert.equal((await client.health(signal)).source, 'local-api')
  const risk = await client.risk(riskInput, signal)
  assert.deepEqual(risk.data, analyzeRisk(riskInput))
  const allocation = await client.allocation(allocationInput, signal)
  assert.equal(allocation.source, 'local-api')
  assert.deepEqual(allocation.data.run, allocate(demoVillages, scenario))
  assert.deepEqual(allocation.data.comparisons, compareStrategies(demoVillages, scenario).map(metrics))
  assert.deepEqual(paths, ['/demo/health', '/demo/api/risk/analyze', '/demo/api/allocation/simulate', '/demo/api/allocation/compare'])
})

test('API failures do not masquerade as local or successful AWS results', async () => {
  const base = 'http://127.0.0.1:8787'
  for (const response of [
    new Response('bad'), Response.json({ source: 'aws-lambda', data: {} }),
    Response.json({ synthetic: true, apiVersion: '1.0', source: 'aws-lambda', data: {} }),
  ]) {
    const client = createApiClient(base, 1000, () => response)
    await assert.rejects(client.risk(riskInput, signal), /incompatible/)
  }
  const busy = createApiClient(base, 1000, () => new Response('private', { status: 429 }))
  await assert.rejects(busy.risk(riskInput, signal), /busy/)
  const denied = createApiClient('http://external.example', 1000, () => assert.fail('No plaintext transmission'))
  await assert.rejects(denied.health(signal), /secure API URL/)
})

test('a hanging request times out and a cancelled request stops', async () => {
  const stall = (_, options) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 1000)
    options.signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(options.signal.reason)
    }, { once: true })
  })
  const client = createApiClient('http://localhost:8787', 25, stall)
  await assert.rejects(client.risk(riskInput, signal), /timed out/)
  const controller = new AbortController()
  const pending = client.risk(riskInput, controller.signal)
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})

test('different run and comparison results are rejected instead of mixing scenarios', async () => {
  const client = createApiClient('https://example.org/demo', 1000, async (url, options) => {
    const response = gateway(url, options)
    if (!url.endsWith('/compare')) return response
    const body = await response.json()
    body.data[1].assisted = 99
    return Response.json(body)
  })
  await assert.rejects(client.allocation(allocationInput, signal), /incompatible/)
})

test('incomplete rows and inconsistent quantities never reach the allocation screen', async () => {
  for (const edit of [
    run => { delete run.rows[0].days },
    run => { run.rows[0].remaining += 1 },
    run => { run.rows.pop() },
    run => { run.warehouseLeft += 1 },
  ]) {
    const client = createApiClient('https://example.org/demo', 1000, async (url, options) => {
      const response = gateway(url, options)
      if (!url.endsWith('/simulate')) return response
      const body = await response.json()
      edit(body.data)
      return Response.json(body)
    })
    await assert.rejects(client.allocation(allocationInput, signal), /incompatible/)
  }
})

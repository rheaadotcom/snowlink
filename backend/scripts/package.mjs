import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'

const dist = new URL('../dist/', import.meta.url)
const source = await readFile(new URL('index.mjs', dist))
// Archive only the handler. Fix ZIP metadata so timestamps don't change hashes.
const zip = zipSync({ 'index.mjs': source }, {
  level: 9, mtime: new Date(2000, 0, 1), os: 3, attrs: 0o100644 << 16,
})
const entries = unzipSync(zip)
assert.deepEqual(Object.keys(entries), ['index.mjs'])
assert.ok(source.equals(entries['index.mjs']))

// The build checks for external dependencies. Import the exact bytes verified above.
// Keep the packaging smoke test offline even if the invoking shell has a table configured.
delete process.env.SNOWLINK_TABLE_NAME
const { handler } = await import(new URL('index.mjs', dist))
const example = async name => JSON.parse(await readFile(new URL('../examples/' + name + '.json', import.meta.url), 'utf8'))
const health = await handler(await example('health-event'))
assert.equal(health.statusCode, 200)
const info = JSON.parse(health.body)
assert.equal(info.app, 'SnowLink')
assert.equal(info.status, 'ok')
for (const [path, input, output] of [
  ['/api/risk/analyze', 'risk', 'risk-response'],
  ['/api/allocation/simulate', 'allocation', 'simulate-response'],
  ['/api/allocation/compare', 'allocation', 'compare-response'],
]) {
  const result = await handler({
    version: '2.0', rawPath: path, requestContext: { http: { method: 'POST' } },
    headers: { 'content-type': 'application/json' }, body: JSON.stringify(await example(input)),
  })
  assert.equal(result.statusCode, 200, path)
  assert.deepEqual(JSON.parse(result.body), { ...await example(output), source: info.source }, path)
}
for (const method of ['POST', 'GET']) {
  const result = await handler({
    version: '2.0', requestContext: { http: { method } },
    rawPath: method === 'POST' ? '/api/simulations' : '/api/simulations/' + 'a'.repeat(32),
    headers: { 'content-type': 'application/json' },
    body: method === 'POST' ? JSON.stringify({ ...await example('allocation'), syntheticData: true }) : undefined,
  })
  assert.equal(result.statusCode, 503)
  assert.equal(JSON.parse(result.body).error.code, 'STORAGE_UNAVAILABLE')
}
console.log('All six packaged routes checked offline. Snapshot storage deliberately unconfigured.')
await writeFile(new URL('snowlink-api.zip', dist), zip)
console.log('Verified backend/dist/snowlink-api.zip · index.handler ·', zip.length, 'bytes')
console.log('SHA-256', createHash('sha256').update(zip).digest('hex'))

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'
import { route } from '../../backend/src/router.ts'
import { memoryRepository } from '../../backend/src/memory.ts'
import { isSimulationId, routes } from '../../src/types/api.ts'

// A real browser exercises the app against the same v2 router as Lambda.
// Intercept all API calls, including preflight, without contacting a table or a deployed stage.
test('explicit save, loading, recovery, private lookup, read-only history and export', async t => {
  const api = 'http://127.0.0.1:18789'
  process.env.VITE_API_BASE_URL = api
  const config = { envDir: false, logLevel: 'error', build: { outDir: 'node_modules/.tmp/snowlink-browser' } }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0, open: false } })
  t.after(() => server.close())
  const base = server.resolvedUrls.local[0].replace(/\/$/, '')
  const browser = await chromium.launch({ channel: process.env.SNOWLINK_BROWSER || 'chrome' })
  t.after(() => browser.close())
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await context.addInitScript(() => {
    let copied = ''
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { copied = value }, readText: async () => copied },
    })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(90000)
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.name))
  const repository = memoryRepository()
  const writes = []
  let reads = 0
  let blockSave = Promise.withResolvers()
  const blockRead = Promise.withResolvers()
  await context.route(api + '/**', async request => {
    const req = request.request()
    const rawPath = new URL(req.url()).pathname
    const method = req.method()
    if (method === 'POST' && rawPath === routes.simulations) {
      writes.push(req.postDataJSON())
      await blockSave.promise
      if (writes.length === 1) {
        return request.fulfill({ status: 503, headers: { 'access-control-allow-origin': base }, json: {} })
      }
    }
    if (method === 'GET' && rawPath.startsWith(routes.simulations + '/')) {
      reads++
      await blockRead.promise
    }
    const response = await route({
      version: '2.0', requestContext: { http: { method } }, rawPath, headers: req.headers(),
      body: req.postData() ?? undefined,
    }, { source: 'local-api', allowedOrigins: base, repository })
    return request.fulfill({ status: response.statusCode, body: response.body, headers: response.headers })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const see = name => page.getByText(name, { exact: true }).first().waitFor()
  const storage = () => page.evaluate(() => localStorage.getItem('snowlink.simulation.v1'))
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

  await page.goto(base + '/simulations', { waitUntil: 'domcontentloaded' })
  await see('No saved simulations yet')
  await page.goto(base + '/allocation', { waitUntil: 'domcontentloaded' })
  await page.locator('[data-source="local-api"]').waitFor()
  const baseline = await storage()
  await page.locator('.scenario-fields input').first().fill('1500')
  await button('Run Allocation').click()
  await page.locator('.allocation-stats').getByText('1,500', { exact: false }).first().waitFor()
  await button('Save Simulation').click()
  assert.equal(writes.length, 0)
  await button('Confirm save').click()
  await see('Saving…')
  assert.ok(await button('Saving…').isDisabled())
  assert.equal(await page.locator('dialog code').count(), 0)
  blockSave.resolve()
  await see('Save not confirmed')
  assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('snowlink.simulations.'))), false)
  blockSave = Promise.withResolvers()
  await button('Retry').click()
  await see('Saving…')
  blockSave.resolve()
  await see('Simulation saved locally')
  assert.equal(writes.length, 2)
  assert.equal(writes[1].scenario.stock, 1500)
  assert.deepEqual(Object.keys(writes[1]).sort(), ['scenario', 'syntheticData', 'villages', 'warehouse'])
  const id = await page.locator('dialog code').innerText()
  assert.ok(isSimulationId(id))
  await button('Copy ID').click()
  await see('Copied')
  assert.ok(await page.evaluate(async value => await navigator.clipboard.readText() === value, id))
  await page.locator('dialog').getByRole('link', { name: 'Saved Simulations' }).click()
  await button('Open').waitFor()
  await page.reload()
  await button('Open').waitFor()
  assert.equal(reads, 0)
  await button('Open').click()
  await see('Opening…')
  blockRead.resolve()
  await see('Saved allocation')
  assert.equal(reads, 1)
  assert.ok(!page.url().includes(id))
  const download = page.waitForEvent('download')
  await button('Export CSV').click()
  const csv = await readFile(await (await download).path(), 'utf8')
  assert.ok(csv.includes(',1500,') && csv.includes('Synthetic data') && !csv.includes(id))
  await button('Close review').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await fits()
  const lookup = page.getByLabel('Simulation ID', { exact: true })
  await lookup.fill('invalid')
  await button('Open by ID').click()
  await see('Couldn’t open this simulation')
  assert.equal(reads, 1)
  await lookup.fill('a'.repeat(32))
  await button('Open by ID').click()
  await see('Simulation not found or expired. Check the ID.')
  await lookup.fill(id)
  await button('Open by ID').click()
  await see('Saved allocation')
  assert.equal(reads, 3)
  await fits()
  assert.equal(await storage(), baseline)
  assert.deepEqual(pageErrors, [])
})

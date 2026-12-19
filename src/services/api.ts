import type { AllocationRun, Scenario } from '../types/allocation.ts'
import { apiVersion, isSimulationId, routes, type AllocationInput, type ApiResult, type Health, type RiskInput,
  type SavedSimulation, type SimulationReference,
  type RiskReport, type SimulationReport, type StrategyMetrics } from '../types/api.ts'
import { isScenario, strategies } from '../utils/allocation.ts'
import { metrics, scenarioFor } from '../utils/analysis.ts'
import { riskOrder } from '../utils/calculations.ts'
import { resources } from '../utils/resources.ts'
import { isReference } from '../utils/snapshots.ts'
import { isVillage } from '../utils/validation.ts'

export class ApiFailure extends Error {}

function endpoint(value: string) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new ApiFailure('Check VITE_API_BASE_URL. Enter an absolute API URL.')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.username || url.password || url.search || url.hash ||
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    throw new ApiFailure('Use a secure API URL without credentials, query parameters or fragments.')
  }
  return url.href.replace(/\/+$/, '')
}

function invalid(): never {
  throw new ApiFailure('The API returned incompatible data. Check that the API and app versions match.')
}

function checkSource(reply: Pick<Health, 'apiVersion' | 'source'>) {
  if (reply?.apiVersion !== apiVersion || !['local-api', 'aws-lambda'].includes(reply.source)) invalid()
}

function quantities(...values: number[]) {
  return values.every(value => Number.isFinite(value) && value >= 0)
}

function validPercent(value: number | null) {
  return value === null || (quantities(value) && value <= 100)
}

const hundredths = (value: number) => Math.round(value * 100)

function checkMetrics(value: StrategyMetrics, scenario: Scenario) {
  const s = value?.scenario
  if (!isScenario(s) || s.resource !== scenario.resource || s.stock !== scenario.stock
      || s.target !== scenario.target || s.isolationDays !== scenario.isolationDays
      || !quantities(value.shortage, value.allocated, value.remaining, value.warehouseLeft,
        value.assisted, value.fullyCovered, value.criticalAssisted)
      || !validPercent(value.coverage) || !validPercent(value.minimumCoverage)
      || hundredths(value.allocated) + hundredths(value.warehouseLeft) !== hundredths(s.stock)
      || hundredths(value.allocated) + hundredths(value.remaining) !== hundredths(value.shortage)
      || (value.coverage === null) !== (value.shortage === 0)) invalid()
}

function checkRun(run: AllocationRun, scenario: Scenario, input?: AllocationInput) {
  checkMetrics(run, scenario)
  if (run.scenario.strategy !== scenario.strategy || !Array.isArray(run.rows)
    || run.rows.length > (input?.villages.length ?? 100)) invalid()
  const ids = new Set(input?.villages.map(village => village.id) ?? run.rows.map(row => row?.village?.id))
  let allocated = 0
  let shortage = 0
  for (const row of run.rows) {
    if (!row || !isVillage(row.village) || !ids.delete(row.village.id)
        || !riskOrder.includes(row.risk) || typeof row.explanation !== 'string'
        || row.days === null || row.postDays === null || row.coverage === null
        || !quantities(row.daily, row.isolationDays, row.available, row.required, row.shortage,
          row.allocated, row.remaining, row.days, row.postDays, row.priority?.score)
        || !validPercent(row.coverage) || row.shortage === 0 || row.priority.score > 100
        || hundredths(row.allocated) + hundredths(row.remaining) !== hundredths(row.shortage)
        || (scenario.resource === 'medicines' && !Number.isInteger(row.allocated))) invalid()
    allocated += hundredths(row.allocated)
    shortage += hundredths(row.shortage)
    for (const key of ['severity', 'urgency', 'isolation', 'vulnerability'] as const) {
      if (!quantities(row.priority.factors?.[key], row.priority.contributions?.[key])
        || row.priority.factors[key] > 1) invalid()
    }
  }
  if (allocated !== hundredths(run.allocated) || shortage !== hundredths(run.shortage)) invalid()
}

const statusText: Record<number, string> = {
  400: 'Check your inputs. The API accepts up to 100 villages and 365 isolation days.',
  403: 'The API denied this request. Check access and allowed origins.',
  404: 'API route unavailable. Check the invoke URL and stage.',
  413: 'This scenario exceeds the API request size limit.',
  429: 'The API is busy. Please wait a moment before retrying.',
}

export function createApiClient(base: string, timeoutMs = 12_000, fetcher = fetch) {
  async function send<T>(path: string, signal: AbortSignal, input?: unknown): Promise<T> {
    const deadline = AbortSignal.timeout(timeoutMs)
    const combined = AbortSignal.any([deadline, signal])
    try {
      const response = await fetcher(endpoint(base) + path, {
        referrerPolicy: 'no-referrer', cache: 'no-store',
        method: input ? 'POST' : 'GET',
        headers: input ? { 'Content-Type': 'application/json' } : {},
        body: input ? JSON.stringify(input) : undefined,
        credentials: 'omit', redirect: 'error', signal: combined,
      })
      if (path.startsWith(routes.simulations)) {
        if (response.status === 404 && !input) throw new ApiFailure('Simulation not found or expired. Check the ID.')
        if (response.status === 409) throw new ApiFailure('The ID was already in use. Try saving again.')
        if (response.status === 400 && input) throw new ApiFailure('Check the scenario limits and use synthetic place names only.')
        if (response.status === 503 || response.status === 404) throw new ApiFailure('Simulation storage is unavailable. Try again later.')
        if (response.status === 504) throw new ApiFailure('Storage timed out. The operation could not be confirmed.')
        if (response.ok && response.status !== (input ? 201 : 200)) invalid()
      }
      if (!response.ok) throw new ApiFailure(statusText[response.status] ?? 'The API could not complete this request.')
      return await response.json()
    } catch (error) {
      if (error instanceof ApiFailure || signal.aborted) throw error
      if (deadline.aborted) throw new ApiFailure('The API timed out. Check your connection and try again.')
      if (error instanceof SyntaxError) invalid()
      throw new ApiFailure('Cannot reach the API. Check your connection or use the local engine.')
    }
  }

  async function post<T>(path: string, input: unknown, signal: AbortSignal) {
    const reply = await send<ApiResult<T>>(path, signal, input)
    checkSource(reply)
    if (reply.synthetic !== true || !reply.data) invalid()
    return reply
  }

  function checkReceipt(reply: ApiResult<unknown>, reference: SimulationReference) {
    checkSource(reply)
    if (reply.synthetic !== true || !isReference(reference) || reference.source !== reply.source
      || reference.expiresAt <= Date.now() / 1000) invalid()
  }

  return {
    get historyKey() { return 'snowlink.simulations.v1:' + endpoint(base) },
    async saveSimulation(input: AllocationInput, signal: AbortSignal) {
      const { villages, warehouse, scenario } = input
      const reply = await post<SimulationReference>(routes.simulations, {
        villages, warehouse, scenario, syntheticData: true,
      }, signal)
      checkReceipt(reply, reply.data)
      const applied = scenarioFor(input)
      for (const key of Object.keys(applied) as (keyof Scenario)[]) {
        if (reply.data.scenario[key] !== applied[key]) invalid()
      }
      return reply.data
    },
    async openSimulation(id: string, signal: AbortSignal) {
      if (!isSimulationId(id)) throw new ApiFailure('Enter the full 32-character simulation ID.')
      const reply = await send<ApiResult<SavedSimulation>>(routes.simulations + '/' + id, signal)
      checkReceipt(reply, reply?.data?.reference)
      if (reply.data.reference.id !== id) invalid()
      checkRun(reply.data.run, reply.data.reference.scenario)
      return reply.data
    },
    async health(signal: AbortSignal) {
      const data = await send<Health>(routes.health, signal)
      checkSource(data)
      if (data.app !== 'SnowLink' || data.status !== 'ok') invalid()
      return data
    },
    async risk(input: RiskInput, signal: AbortSignal) {
      const reply = await post<RiskReport>(routes.risk, input, signal)
      const data = reply.data
      if (data.isolationDays !== input.isolationDays || !riskOrder.includes(data.overallRisk)) invalid()
      for (const key of resources) {
        const value = data.resources?.[key]
        if (!value || !riskOrder.includes(value.risk) || typeof value.explanation !== 'string'
            || !quantities(value.available, value.required, value.shortage)
            || !(value.days === null || quantities(value.days))) invalid()
      }
      return reply
    },
    async allocation(input: AllocationInput, signal: AbortSignal): Promise<ApiResult<SimulationReport>> {
      const [simulation, comparison] = await Promise.all([
        post<AllocationRun>(routes.simulate, input, signal),
        post<StrategyMetrics[]>(routes.compare, input, signal),
      ])
      const run = simulation.data
      const comparisons = comparison.data
      checkRun(run, scenarioFor(input), input)
      if (comparison.source !== simulation.source || !Array.isArray(comparisons)
        || comparisons.length !== strategies.length) invalid()
      const selected = metrics(run)
      for (const [i, summary] of comparisons.entries()) {
        checkMetrics(summary, run.scenario)
        if (summary.scenario.strategy !== strategies[i]) invalid()
        if (summary.scenario.strategy === run.scenario.strategy) {
          for (const key of Object.keys(selected) as (keyof StrategyMetrics)[]) {
            if (key !== 'scenario' && selected[key] !== summary[key]) invalid()
          }
        }
      }
      return { ...simulation, data: { run, comparisons } }
    },
  }
}

const baseUrl = import.meta.env?.VITE_API_BASE_URL?.trim() ?? ''
export const remoteApi = baseUrl ? createApiClient(baseUrl) : null

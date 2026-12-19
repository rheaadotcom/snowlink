import { randomBytes } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { AllocationRow, Scenario } from '../../src/types/allocation.ts'
import type { Simulation } from '../../src/types/index.ts'
import { isSimulationId, retentionSeconds, type ApiSource, type SavedSimulation,
  type SimulationReference, type StrategyMetrics } from '../../src/types/api.ts'
import { metrics, scenarioFor } from '../../src/utils/analysis.ts'
import { isReference } from '../../src/utils/snapshots.ts'
import { RequestError } from './http.ts'
import type { SnapshotRepository } from './repository.ts'
import { simulate } from './services.ts'
import { allocationInput, snapshotInput } from './validation.ts'

type StoredRow = Omit<AllocationRow, 'village'> & { villageIndex: number }

export interface SnapshotItem {
  id: string
  entityType: 'Simulation'
  schemaVersion: 1
  syntheticData: true
  createdAt: string
  expiresAt: number
  resourceType: Scenario['resource']
  allocationStrategy: Scenario['strategy']
  warehouseStock: number
  isolationScenario: number | null
  validatedScenarioInputs: Simulation & { scenario: Scenario }
  allocationResults: StoredRow[]
  summaryMetrics: StrategyMetrics
}

const maxSnapshotBytes = 300 * 1024
const fits = (item: SnapshotItem) => Buffer.byteLength(JSON.stringify(item)) <= maxSnapshotBytes

function storage(repo?: SnapshotRepository) {
  if (!repo) throw new RequestError(503, 'STORAGE_UNAVAILABLE', 'Simulation storage is not configured.')
  return repo
}

function reference(item: SnapshotItem, source: ApiSource, repo: SnapshotRepository): SimulationReference {
  const { id, createdAt, expiresAt, validatedScenarioInputs: { scenario } } = item
  return { id, createdAt, expiresAt, scenario, source, storage: repo.storage }
}

export async function saveSnapshot(body: unknown, source: ApiSource, repository?: SnapshotRepository) {
  const input = snapshotInput(body)
  const repo = storage(repository)
  const run = simulate(input)
  const { scenario } = run
  const now = Date.now()
  const index = new Map(input.villages.map((village, i) => [village.id, i]))
  const item: SnapshotItem = {
    id: randomBytes(24).toString('base64url'), entityType: 'Simulation', schemaVersion: 1, syntheticData: true,
    createdAt: new Date(now).toISOString(), expiresAt: Math.floor(now / 1000) + retentionSeconds,
    resourceType: scenario.resource, allocationStrategy: scenario.strategy,
    warehouseStock: scenario.stock, isolationScenario: scenario.isolationDays,
    validatedScenarioInputs: { ...input, scenario },
    // Store each village once. Preserve the original scores, order, quantities and explanations.
    allocationResults: run.rows.map(({ village, ...row }) => ({ villageIndex: index.get(village.id)!, ...row })),
    summaryMetrics: metrics(run),
  }
  if (!fits(item)) throw new RequestError(413, 'SNAPSHOT_TOO_LARGE', 'This simulation is too large to save.')
  await repo.put(item)
  return reference(item, source, repo)
}

function missing(): never {
  throw new RequestError(404, 'SIMULATION_NOT_FOUND', 'This simulation was not found or has expired.')
}

export async function openSnapshot(id: string, source: ApiSource, repository?: SnapshotRepository): Promise<SavedSimulation> {
  if (!isSimulationId(id)) throw new RequestError(400, 'INVALID_ID', 'Enter a valid simulation identifier.')
  const repo = storage(repository)
  const item = await repo.get(id) as SnapshotItem | undefined
  // TTL cleanup is asynchronous. Enforce the cutoff on every read, even before DynamoDB deletes the item.
  if (!item || item.id !== id || item.entityType !== 'Simulation' || item.schemaVersion !== 1
    || item.syntheticData !== true || !Number.isSafeInteger(item.expiresAt)
    || item.expiresAt <= Math.floor(Date.now() / 1000) || !fits(item)) missing()

  try {
    const inputs = allocationInput(item.validatedScenarioInputs)
    const scenario = scenarioFor(inputs)
    const receipt = reference(item, source, repo)
    if (!isReference(receipt) || !isDeepStrictEqual(receipt.scenario, scenario)
      || !isDeepStrictEqual(item.summaryMetrics.scenario, scenario)
      || !Array.isArray(item.allocationResults) || item.allocationResults.length > inputs.villages.length) missing()
    const used = new Set<number>()
    const rows = item.allocationResults.map(({ villageIndex, ...row }) => {
      if (!Number.isInteger(villageIndex) || !inputs.villages[villageIndex] || used.has(villageIndex)) missing()
      used.add(villageIndex)
      return { ...row, village: inputs.villages[villageIndex] }
    })
    return { reference: receipt, run: { ...item.summaryMetrics, rows } }
  } catch {
    // Never return arbitrary table records or internal validation details to a bearer.
    return missing()
  }
}

import type { AllocationInput, RiskInput } from '../../src/types/api.ts'
import type { ResourceInventory, Village } from '../../src/types/index.ts'
import { isScenario, strategies } from '../../src/utils/allocation.ts'
import { scenarioFor } from '../../src/utils/analysis.ts'
import { isInventory, isVillage } from '../../src/utils/validation.ts'
import { resources } from '../../src/utils/resources.ts'
import { RequestError } from './http.ts'

const villageKeys = ['id', 'name', 'state', 'population', 'vulnerablePopulation',
  'isolationDays', 'inventory', 'dailyConsumption']

function invalid(message: string): never {
  throw new RequestError(400, 'INVALID_INPUT', message)
}

function shape(value: unknown, required: string[], optional: string[] = []): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && required.every(key => Object.hasOwn(value, key))
    && Object.keys(value).every(key => required.includes(key) || optional.includes(key))
}

function supplies(value: unknown, daily = false): value is ResourceInventory {
  return shape(value, resources) && isInventory(value, daily)
}

function validDays(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 365
}

function validVillage(value: unknown): value is Village {
  return shape(value, villageKeys) && isVillage(value) && validDays(value.isolationDays)
    && value.population <= 10_000_000
    && [value.id, value.name, value.state].every(text => text.trim() === text && !/\p{Cc}/u.test(text))
    && supplies(value.inventory) && supplies(value.dailyConsumption, true)
}

export function riskInput(value: unknown): RiskInput {
  if (!shape(value, ['inventory', 'dailyConsumption', 'isolationDays'])) {
    return invalid('Provide inventory, dailyConsumption and isolationDays.')
  }
  const { inventory, dailyConsumption, isolationDays } = value
  if (!supplies(inventory) || !supplies(dailyConsumption, true)) return invalid('Invalid inventory or daily consumption.')
  if (!validDays(isolationDays)) return invalid('Isolation must be 0 to 365 whole days.')
  return { inventory, dailyConsumption, isolationDays }
}

export function snapshotInput(value: unknown): AllocationInput {
  if (!shape(value, ['syntheticData', 'villages', 'warehouse', 'scenario']) || value.syntheticData !== true) {
    return invalid('Confirm syntheticData and submit only villages, warehouse and scenario.')
  }
  const { villages, warehouse, scenario } = value
  const input = allocationInput({ villages, warehouse, scenario })
  // Limit stored text to place labels and identifiers. No notes, contact fields, links or secrets.
  for (const village of input.villages) {
    // InventoryDialog generates four unsigned 32-bit integers separated by hyphens.
    const internalId = /^(?:\d{1,10}-){3}\d{1,10}$/.test(village.id)
    if (!/^[\p{L}\p{M}\p{N}_.-]+$/u.test(village.id)
      || (!internalId && /\d{10,}/.test(village.id))
      || ![village.name, village.state].every(label =>
        /^[\p{L}\p{M}\p{N} .,'’()-]+$/u.test(label) && !/\d{10,}/.test(label))
      || [village.id, village.name, village.state].some(label =>
        /(?:AKIA|ASIA)[A-Z0-9]{16}|gh[pousr]_[a-z0-9]{20,}/i.test(label))) {
      return invalid('Use synthetic village identifiers and place names only.')
    }
  }
  return input
}

export function allocationInput(value: unknown): AllocationInput {
  if (!shape(value, ['villages', 'warehouse', 'scenario'])) {
    return invalid('Provide villages, warehouse and scenario.')
  }
  const { villages, warehouse, scenario } = value
  if (!Array.isArray(villages) || villages.length > 100 || !villages.every(validVillage)) {
    return invalid('Expected up to 100 valid villages with isolation of 0 to 365 days.')
  }
  if (new Set(villages.map(village => village.id)).size !== villages.length) return invalid('Village IDs must be unique.')
  if (!supplies(warehouse)) return invalid('Invalid warehouse stock.')
  if (!shape(scenario, ['resource', 'strategy'], ['target', 'stock', 'isolationDays'])
      || (scenario.stock !== undefined && typeof scenario.stock !== 'number')
      || (scenario.target !== undefined && typeof scenario.target !== 'number')
      || (scenario.isolationDays != null && !validDays(scenario.isolationDays))) {
    return invalid('Invalid scenario. Check resource, strategy, stock, target and isolation days.')
  }
  // Reject missing/unknown fields above. Validate defaults with the same policy as the UI.
  const resource = resources.find(item => item === scenario.resource)
  const strategy = strategies.find(item => item === scenario.strategy)
  if (!resource || !strategy) return invalid('Unknown resource or strategy.')
  const { stock, target, isolationDays } = scenario
  const resolved = scenarioFor({ villages, warehouse, scenario: { resource, strategy, stock, target, isolationDays } })
  if (!isScenario(resolved)) return invalid('Invalid resource, strategy, stock or balanced target.')
  return { villages, warehouse, scenario: resolved }
}

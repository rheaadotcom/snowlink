import type { ResourceInventory, Village } from '../types/index.ts'
import { resources } from './resources.ts'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validNumber(value: unknown, whole = false): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e9
    && (whole ? Number.isInteger(value) : Math.round(value * 100) / 100 === value)
}

function validText(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 80
}

export function isInventory(value: unknown, daily = false): value is ResourceInventory {
  return record(value) && resources.every(key => validNumber(value[key], !daily && key === 'medicines'))
}

export function isVillage(value: unknown): value is Village {
  return record(value) && validText(value.id) && validText(value.name) && validText(value.state)
    && validNumber(value.population, true) && value.population > 0
    && validNumber(value.vulnerablePopulation, true) && value.vulnerablePopulation <= value.population
    && validNumber(value.isolationDays, true) && isInventory(value.inventory)
    && isInventory(value.dailyConsumption, true)
}

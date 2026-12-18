import { demoVillages } from '../data/villages.ts'
import { demoWarehouse } from '../data/warehouse.ts'
import type { Simulation } from '../types/index.ts'
import { isInventory, isVillage } from '../utils/validation.ts'

const key = 'snowlink.simulation.v1'
export const demo: Simulation = { villages: demoVillages, warehouse: demoWarehouse }

export function validSimulation(value: unknown): value is Simulation {
  if (!value || typeof value !== 'object' || !('warehouse' in value) || !('villages' in value)) return false
  const { warehouse, villages } = value
  return isInventory(warehouse) && Array.isArray(villages) && villages.every(isVillage)
    && new Set(villages.map(v => v.id)).size === villages.length
}

export interface SimulationService {
  load(): { data: Simulation; warning: string }
  save(data: Simulation): string
}

export const localSimulation: SimulationService = {
  load() {
    try {
      const raw = localStorage.getItem(key)
      const data: unknown = raw === null ? demo : JSON.parse(raw)
      if (validSimulation(data)) return { data, warning: '' }
    } catch {
      // Includes malformed JSON and storage access blocked by browser policy.
    }
    return { data: demo, warning: 'Saved data could not be read. Showing the demo dataset.' }
  },
  save(data) {
    try {
      localStorage.setItem(key, JSON.stringify(data))
      return ''
    } catch {
      return 'Browser storage unavailable. Changes will last only until you reload.'
    }
  },
}

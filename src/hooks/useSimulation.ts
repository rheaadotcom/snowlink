import { createContext, useContext } from 'react'
import type { Scenario } from '../types/allocation'
import type { ResourceType, Simulation, Village, Warehouse } from '../types'

export interface SimulationContextValue extends Simulation {
  scenario?: Scenario
  setScenario: (scenario?: Scenario) => void
  resource: ResourceType
  setResource: (resource: ResourceType) => void
  saveVillage: (village: Village) => void
  deleteVillage: (id: string) => void
  saveWarehouse: (warehouse: Warehouse) => void
  reset: () => void
  notify: (message: string) => void
}

export const SimulationContext = createContext<SimulationContextValue | null>(null)

export function useSimulation() {
  const value = useContext(SimulationContext)
  if (!value) throw new Error('SimulationProvider is missing')
  return value
}

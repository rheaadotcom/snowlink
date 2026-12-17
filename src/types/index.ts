export type ResourceType = 'food' | 'water' | 'medicines' | 'fuel'
export type ResourceInventory = Record<ResourceType, number>
export type Warehouse = ResourceInventory
export type RiskLevel = 'Critical' | 'High' | 'Moderate' | 'Sufficient'

export interface Village {
  id: string
  name: string
  state: string
  population: number
  vulnerablePopulation: number
  isolationDays: number
  inventory: ResourceInventory
  dailyConsumption: ResourceInventory
}

export interface Simulation {
  villages: Village[]
  warehouse: Warehouse
}

export interface RiskAssessment {
  available: number
  required: number
  shortage: number
  /** Null means no daily consumption. */
  days: number | null
  risk: RiskLevel
}

export interface AllocationResult {
  stock: number
  shortage: number
  /** Null means no shortage. */
  coverage: number | null
  unmet: number
  priority: Village[]
}

export interface ActionPlan {
  village: Village
  risk: RiskLevel
  needs: { resource: ResourceType; assessment: RiskAssessment }[]
}

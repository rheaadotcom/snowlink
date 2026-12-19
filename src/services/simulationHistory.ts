import type { SimulationReference } from '../types/api.ts'
import { isReference } from '../utils/snapshots.ts'

const maxReferences = 50

// Allowlist receipt fields. Allocation results, village data and approval history never belong here.
function receipt(value: SimulationReference): SimulationReference {
  const { id, createdAt, expiresAt, storage, source } = value
  const { resource, strategy, stock, isolationDays, target } = value.scenario
  return { id, createdAt, expiresAt, storage, source, scenario: { resource, strategy, stock, isolationDays, target } }
}

export function readHistory(key: string): SimulationReference[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(raw)) return []
    const seen = new Set<string>()
    return raw.filter(isReference).filter(item => {
      if (item.expiresAt <= Date.now() / 1000 || seen.has(item.id)) return false
      seen.add(item.id)
      return true
    }).slice(0, maxReferences).map(receipt)
  } catch {
    return []
  }
}

export function remember(key: string, item: SimulationReference) {
  const history = [receipt(item), ...readHistory(key).filter(row => row.id !== item.id)].slice(0, maxReferences)
  try {
    localStorage.setItem(key, JSON.stringify(history))
    return { history, remembered: true }
  } catch {
    return { history, remembered: false }
  }
}

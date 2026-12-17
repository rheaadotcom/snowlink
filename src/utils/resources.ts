import type { ResourceType } from '../types/index.ts'

export const resources: ResourceType[] = ['food', 'water', 'medicines', 'fuel']
export const labels: Record<ResourceType, string> = {
  food: 'Food', water: 'Drinking Water', medicines: 'Medicines', fuel: 'Heating Fuel',
}
export const units: Record<ResourceType, string> = {
  food: 'kg', water: 'L', medicines: 'kits', fuel: 'L',
}

export function fmt(value: number, maximumFractionDigits = 2) {
  if (value > 0 && value < 10 ** -maximumFractionDigits) return '<' + 10 ** -maximumFractionDigits
  return value.toLocaleString('en-US', { maximumFractionDigits })
}

export function duration(days: number | null) {
  return days === null ? 'No usage' : fmt(days, 1) + (days === 1 ? ' day' : ' days')
}

export function percent(coverage: number | null) {
  if (coverage === null) return 'No shortage'
  if (coverage > 99.95 && coverage < 100) return '>99.9%'
  return fmt(coverage, 1) + '%'
}

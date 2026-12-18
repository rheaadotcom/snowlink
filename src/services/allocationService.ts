import type { AllocationRun } from '../types/allocation.ts'
import { strategyLabels } from '../utils/allocation.ts'
import { labels, units } from '../utils/resources.ts'

// Preserve embedded quotes, commas and line breaks. Neutralize user-entered
// spreadsheet formulas even when preceded by whitespace.
function field(value: number | string) {
  if (typeof value === 'number') return String(value)
  const cleaned = value.replaceAll('\0', '')
  const safe = /^\s*[=+@-]|^[\t\r\n]/u.test(cleaned) ? "'" + cleaned : cleaned
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function allocationCsv(run: AllocationRun) {
  const { scenario, rows } = run
  const { resource, strategy, stock, target } = scenario
  const header = ['Village', 'State', 'Resource', 'Unit', 'Priority score', 'Risk',
    'Original shortage', 'Recommended allocation', 'Remaining shortage', 'Allocation strategy',
    'Scenario stock', 'Isolation days', 'Balanced target (%)', 'Explanation', 'Disclosure']
  const records = rows.map(row => [
    row.village.name, row.village.state, labels[resource], units[resource],
    row.priority.score, row.risk, row.shortage, row.allocated, row.remaining,
    strategyLabels[strategy], stock, row.isolationDays, strategy === 'balanced' ? target : '',
    row.explanation, 'Simulation only. Synthetic data. No stock has been dispatched or delivered.',
  ])
  return [header, ...records].map(record => record.map(field).join(',')).join('\r\n') + '\r\n'
}

export function downloadCsv(run: AllocationRun) {
  const csv = new Blob(['\uFEFF', allocationCsv(run)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(csv)
  const link = document.createElement('a')
  link.href = url
  link.download = `snowlink-simulation-${run.scenario.resource}-${run.scenario.strategy}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

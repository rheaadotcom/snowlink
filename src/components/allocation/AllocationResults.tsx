import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { AllocationRun, AllocationRow } from '../../types/allocation'
import { riskOrder } from '../../utils/calculations'
import { duration, fmt, labels, percent, units } from '../../utils/resources'
import { EmptyState } from '../ui/EmptyState'
import { RiskIndicator } from '../ui/RiskIndicator'
import { PriorityBreakdown } from './PriorityBreakdown'

const columns = {
  village: 'Village', priority: 'Priority score', risk: 'Risk level', shortage: 'Original shortage',
  allocated: 'Recommended allocation', remaining: 'Remaining shortage', coverage: 'Coverage',
  postDays: 'Stock after allocation',
}
type Column = keyof typeof columns
const keys = Object.keys(columns) as Column[]

function compare(a: AllocationRow, b: AllocationRow, sort: Column) {
  switch (sort) {
    case 'village': return a.village.name.localeCompare(b.village.name)
    case 'priority': return a.priority.score - b.priority.score
    case 'risk': return riskOrder.indexOf(a.risk) - riskOrder.indexOf(b.risk)
    default: return (a[sort] ?? 0) - (b[sort] ?? 0)
  }
}

function ResultRow({ row, unit }: { row: AllocationRow, unit: string }) {
  const [expanded, setExpanded] = useState(false)
  const detailsId = useId()
  const { village, priority, risk, shortage, allocated, remaining, coverage, postDays } = row

  return (
    <tbody>
      <tr>
        <th scope="row">{village.name}<span className="muted">{village.state}</span></th>
        <td>
          <small>{columns.priority}</small>
          {fmt(priority.score)}<span className="muted"> / 100</span>
          <span className="value-track" aria-hidden><span style={{ width: priority.score + '%' }} /></span>
        </td>
        <td><small>{columns.risk}</small><RiskIndicator risk={risk} /></td>
        <td><small>{columns.shortage}</small>{fmt(shortage)} {unit}</td>
        <td><small>{columns.allocated}</small><strong>{fmt(allocated)} {unit}</strong></td>
        <td><small>{columns.remaining}</small>{fmt(remaining)} {unit}</td>
        <td><small>{columns.coverage}</small>{percent(coverage)}</td>
        <td><small>{columns.postDays}</small>{duration(postDays)}</td>
        <td>
          <button className="explain-button" aria-label={`Explain allocation for ${village.name}`}
            aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded(!expanded)}>
            Explain <ChevronDown size={14} aria-hidden />
          </button>
        </td>
      </tr>
      <tr id={detailsId} hidden={!expanded}>
        <td colSpan={9}>{expanded && <PriorityBreakdown row={row} unit={unit} />}</td>
      </tr>
    </tbody>
  )
}

export function AllocationResults({ run }: { run: AllocationRun }) {
  const [search, setSearch] = useState('')
  const [risk, setRisk] = useState('')
  const [sort, setSort] = useState<Column>('priority')
  const [ascending, setAscending] = useState(false)
  const SortIcon = ascending ? ArrowUp : ArrowDown
  const query = search.trim().toLowerCase()
  const results = run.rows
    .filter(row => (!risk || row.risk === risk) && row.village.name.toLowerCase().includes(query))
    .sort((a, b) => compare(a, b, sort) * (ascending ? 1 : -1))

  function changeSort(column: Column) {
    setAscending(column === sort ? !ascending : column === 'village' || column === 'risk')
    setSort(column)
  }

  return (
    <section className="card allocation-results">
      <div className="allocation-toolbar">
        <div>
          <h2>Allocation Results</h2>
          <p className="muted">{run.assisted} of {run.rows.length} villages proposed for assistance · {fmt(run.warehouseLeft)} {units[run.scenario.resource]} left in scenario stock</p>
        </div>
        <div className="allocation-filters">
          <input className="field" type="search" placeholder="Search" aria-label="Search villages"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="field" aria-label="Filter by risk" value={risk} onChange={e => setRisk(e.target.value)}>
            <option value="">All risks</option>
            {riskOrder.map(level => <option key={level}>{level}</option>)}
          </select>
          <div className="results-sort">
            <select className="field" aria-label="Sort results" value={sort} onChange={e => changeSort(e.target.value as Column)}>
              {keys.map(key => <option key={key} value={key}>{columns[key]}</option>)}
            </select>
            <button className="btn" aria-label={ascending ? 'Sort descending' : 'Sort ascending'} onClick={() => changeSort(sort)}>
              <SortIcon size={16} aria-hidden />
            </button>
          </div>
        </div>
      </div>
      {results.length ? (
        <table aria-label={`${labels[run.scenario.resource]} recommendations`}>
          <thead>
            <tr>
              {keys.map(key => (
                <th scope="col" key={key} aria-sort={key === sort ? (ascending ? 'ascending' : 'descending') : undefined}>
                  <button onClick={() => changeSort(key)}>
                    {columns[key]} {sort === key && <SortIcon size={13} aria-hidden />}
                  </button>
                </th>
              ))}
              <th scope="col"><span className="sr-only">Explanation</span></th>
            </tr>
          </thead>
          {results.map(row => <ResultRow key={row.village.id} row={row} unit={units[run.scenario.resource]} />)}
        </table>
      ) : (
        <EmptyState title="No matching villages" description="Try another village name or risk level."
          action={<button className="btn" onClick={() => { setSearch(''); setRisk('') }}>Clear filters</button>} />
      )}
    </section>
  )
}

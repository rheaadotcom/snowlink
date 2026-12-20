import { useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, Pencil, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import type { Village } from '../../types'
import { assess, riskOrder } from '../../utils/calculations'
import { duration, fmt, labels, units } from '../../utils/resources'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { EmptyState } from '../ui/EmptyState'
import { ResourceSelector } from '../ui/ResourceSelector'
import { RiskIndicator } from '../ui/RiskIndicator'
import { VillageDetails } from './VillageDetails'
import { VillageForm } from './VillageForm'
import './inventory.css'

const columns = {
  name: 'Village',
  population: 'Population',
  isolationDays: 'Isolation',
  days: 'Stock left',
  shortage: 'Shortage',
  risk: 'Risk level',
}
type Column = keyof typeof columns
const keys = Object.keys(columns) as Column[]
type Dialog = { action: 'details' | 'edit' | 'delete', village: Village }

export function VillageTable({ inventory = false }: { inventory?: boolean }) {
  const { villages, resource, deleteVillage } = useSimulation()
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [search, setSearch] = useState('')
  const [risk, setRisk] = useState('')
  const [state, setState] = useState('')
  const [sort, setSort] = useState<Column>('risk')
  const [ascending, setAscending] = useState(true)
  const states = [...new Set(villages.map(v => v.state))].sort()
  const activeState = states.includes(state) ? state : ''
  const query = search.trim().toLowerCase()
  const rows = villages
    .filter(v => (!activeState || v.state === activeState) && `${v.name} ${v.state}`.toLowerCase().includes(query))
    .map(village => ({ ...village, ...assess(village, resource), village }))
    .filter(row => !risk || row.risk === risk)
    .sort((a, b) => {
      const diff = sort === 'name' ? a.name.localeCompare(b.name)
        : sort === 'risk' ? b.shortage / (b.required || 1) - a.shortage / (a.required || 1)
        : (a[sort] ?? Infinity) - (b[sort] ?? Infinity)
      return (ascending ? diff : -diff) || a.name.localeCompare(b.name)
    })

  function toggleSort(column: Column) {
    setAscending(column === sort ? !ascending : column === 'name' || column === 'risk' || column === 'days')
    setSort(column)
  }

  function clearFilters() {
    setRisk('')
    setState('')
    setSearch('')
  }

  const close = () => setDialog(null)
  const SortArrow = ascending ? ArrowUp : ArrowDown
  const title = inventory ? 'Village Records' : 'Village Priority Overview'

  return (
    <section className="card village-directory" aria-label={title}>
      <div className="directory-toolbar">
        <h2>
          {title}
          <span className="directory-count"><span className="sr-only">Matching villages </span>{fmt(rows.length)}</span>
        </h2>
        <div className="directory-filters">
          <label className="village-search">
            <Search aria-hidden size={16} />
            <input type="search" aria-label="Search villages" className="field" placeholder="Search villages"
              value={search} onChange={event => setSearch(event.target.value)} />
          </label>
          {inventory && (
            <select aria-label="Filter by state" className="field" value={activeState} onChange={event => setState(event.target.value)}>
              <option value="">All states</option>
              {states.map(value => <option key={value}>{value}</option>)}
            </select>
          )}
          <select aria-label="Filter by risk level" className="field" value={risk} onChange={event => setRisk(event.target.value)}>
            <option value="">All risks</option>
            {riskOrder.map(value => <option key={value}>{value}</option>)}
          </select>
          <ResourceSelector />
        </div>
      </div>
      {!rows.length ? (
        villages.length > 0 ? (
          <EmptyState title="No matching villages" description="Try a different village, state or risk level."
            action={<button className="btn" onClick={clearFilters}>Clear filters</button>} />
        ) : (
          <EmptyState title="No villages yet" description="Add a village to assess its inventory."
            action={inventory ? undefined : <Link to="/inventory" className="btn">Open Village Inventory</Link>} />
        )
      ) : (
        <>
          <div className="directory-sort">
            <select aria-label="Sort villages by" className="field" value={sort} onChange={event => toggleSort(event.target.value as Column)}>
              {keys.map(key => <option key={key} value={key}>Sort by {columns[key].toLowerCase()}</option>)}
            </select>
            <button className="btn" onClick={() => toggleSort(sort)} aria-label={ascending ? 'Sort descending' : 'Sort ascending'}>
              <SortArrow size={16} />
            </button>
          </div>
          <table className="village-table" aria-label={`${labels[resource]} inventory and risk`}>
            <thead>
              <tr>
                {keys.map(key => (
                  <th key={key} scope="col" aria-sort={key === sort ? (ascending ? 'ascending' : 'descending') : undefined}>
                    <button onClick={() => toggleSort(key)}>
                      {columns[key]}{key === sort ? <SortArrow size={13} /> : <ArrowUpDown size={12} />}
                    </button>
                  </th>
                ))}
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ village, days, shortage, risk, required }) => (
                <tr key={village.id}>
                  <th scope="row">{village.name}<span>{village.state}</span></th>
                  <td data-label="Population">{fmt(village.population)}</td>
                  <td data-label="Isolation">{duration(village.isolationDays)}</td>
                  <td data-label="Stock left">
                    {duration(days)}
                    {required > 0 && (
                      <span className="value-track" aria-hidden>
                        <span style={{ width: (1 - shortage / required) * 100 + '%' }} />
                      </span>
                    )}
                  </td>
                  <td data-label="Shortage">{fmt(shortage)} {units[resource]}</td>
                  <td><RiskIndicator risk={risk} /></td>
                  <td>
                    <div className="directory-actions">
                      <button className="directory-view" aria-label={`View details for ${village.name}`}
                        onClick={() => setDialog({ action: 'details', village })}>View <ArrowUpRight size={15} /></button>
                      {inventory && <>
                        <button className="inventory-icon" aria-label={`Edit ${village.name}`} title="Edit village"
                          onClick={() => setDialog({ action: 'edit', village })}><Pencil size={15} /></button>
                        <button className="inventory-icon inventory-remove" aria-label={`Delete ${village.name}`} title="Delete village"
                          onClick={() => setDialog({ action: 'delete', village })}><Trash2 size={15} /></button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {dialog?.action === 'details' && <VillageDetails village={dialog.village} onClose={close} />}
      {dialog?.action === 'edit' && <VillageForm village={dialog.village} onClose={close} />}
      {dialog?.action === 'delete' && (
        <ConfirmDialog title="Delete village?" confirmLabel="Delete village"
          description={`This removes ${dialog.village.name} in ${dialog.village.state} and its inventory from the simulation. This cannot be undone.`}
          onClose={close} onConfirm={() => { deleteVillage(dialog.village.id); close() }} />
      )}
    </section>
  )
}

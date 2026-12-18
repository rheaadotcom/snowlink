import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import { allocation, assess } from '../../utils/calculations'
import { fmt, labels, percent, resources, units } from '../../utils/resources'
import { ResourceIcon } from '../inventory/StockFields'

export function WarehouseSummary() {
  const { villages, warehouse } = useSimulation()
  const summaries = resources.map(key => {
    const required = villages.reduce((sum, village) => sum + assess(village, key).required, 0)
    return { key, required, ...allocation(villages, warehouse, key) }
  })
  return (
    <details className="card planning-panel warehouse-summary">
      <summary>Stored Warehouse Coverage <ChevronDown size={18} aria-hidden /></summary>
      <div className="inventory-heading">
        <p className="muted">Based on saved inventory and each village’s stored isolation period.</p>
        <Link className="planning-link" to="/inventory">Manage inventory <ArrowUpRight size={15} aria-hidden /></Link>
      </div>
      <div className="coverage-matrix">
        <div className="matrix-head" aria-hidden>
          <span>Resource</span><span>Total required</span><span>Shortage</span>
          <span>Warehouse</span><span>Potential coverage</span><span>Unmet demand</span>
        </div>
        {summaries.map(({ key, required, shortage, stock, coverage, unmet }) => (
          <div key={key} className="matrix-row">
            <h3 className="stock-name"><ResourceIcon resource={key} />{labels[key]}</h3>
            <span><small>Total required</small>{fmt(required)} {units[key]}</span>
            <span><small>Shortage</small>{fmt(shortage)} {units[key]}</span>
            <span><small>Warehouse</small>{fmt(stock)} {units[key]}</span>
            <span>
              <small>Potential coverage</small>
              {percent(coverage)}
              {coverage !== null && <span className="coverage-meter"><span style={{ width: coverage + '%' }} /></span>}
            </span>
            <span><small>Unmet demand</small>{fmt(unmet)} {units[key]}</span>
          </div>
        ))}
      </div>
    </details>
  )
}

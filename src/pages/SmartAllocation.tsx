import { ArrowUpRight, ClipboardList, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ResourceIcon } from '../components/inventory/StockFields'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ResourceSelector } from '../components/ui/ResourceSelector'
import { RiskIndicator } from '../components/ui/RiskIndicator'
import { useSimulation } from '../hooks/useSimulation'
import { allocation, assess } from '../utils/calculations'
import { duration, fmt, labels, percent, resources, units } from '../utils/resources'
import '../components/inventory/inventory.css'
import './planning.css'

export default function SmartAllocation() {
  const { villages, warehouse, resource } = useSimulation()
  const summaries = resources.map(key => {
    const required = villages.reduce((sum, village) => sum + assess(village, key).required, 0)
    return { key, required, ...allocation(villages, warehouse, key) }
  })
  const { priority } = summaries.find(row => row.key === resource)!
  const unit = units[resource]

  return (
    <div className="stack">
      <PageHeader
        title="Smart Allocation"
        description="Compare potential coverage across resources and review village priorities."
        action={<Link className="btn primary" to="/plans"><ClipboardList size={16} />View Action Plans</Link>}
      />
      <aside className="planning-note">
        <Info size={18} />
        <p><strong>Simulation preview.</strong> Advanced allocation is planned for Phase 2. No warehouse stock has been assigned.</p>
      </aside>
      <section className="card planning-panel">
        <div className="inventory-heading">
          <h2>Warehouse Coverage</h2>
          <Link className="planning-link" to="/inventory">Manage inventory <ArrowUpRight size={15} /></Link>
        </div>
        <p className="muted">Shortage counts each village’s deficit after using its own stock.</p>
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
      </section>
      <section className="card planning-panel">
        <div className="inventory-heading">
          <h2>Village Priority</h2>
          <ResourceSelector />
        </div>
        <p className="muted">Ranked by the share of each village’s {labels[resource].toLowerCase()} requirement that is missing.</p>
        {priority.length ? (
          <ol className="priority-list">
            {priority.map((village, index) => {
              const { risk, required, shortage, days } = assess(village, resource)
              return (
                <li key={village.id}>
                  <div className="priority-place">
                    <span>{index + 1}</span>
                    <div><h3>{village.name}</h3><p>{village.state}</p></div>
                  </div>
                  <RiskIndicator risk={risk} />
                  <span><small>Stock left</small>{duration(days)}</span>
                  <span><small>Required</small>{fmt(required)} {unit}</span>
                  <span><small>Shortage</small>{fmt(shortage)} {unit}</span>
                  <Link className="planning-link" aria-label={`Assess ${village.name}`} to={`/risk?village=${encodeURIComponent(village.id)}`}>
                    Assess <ArrowUpRight size={15} />
                  </Link>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState title={villages.length ? 'No shortage' : 'No village records'}
            description={villages.length ? 'Every village has enough for its isolation period.' : 'Add a village to calculate resource demand.'}
            action={!villages.length && <Link className="btn" to="/inventory">Open Village Inventory</Link>} />
        )}
      </section>
    </div>
  )
}


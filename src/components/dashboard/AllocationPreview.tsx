import { ArrowRight, Route } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import type { AllocationResult } from '../../types'
import { fmt, labels, percent, units } from '../../utils/resources'

export function AllocationPreview({ result }: { result: AllocationResult }) {
  const { resource } = useSimulation()
  const { stock, shortage, coverage, unmet, priority } = result
  const unit = units[resource]
  const count = priority.length
  const names = priority.slice(0, 2).map(village => village.name).join(' and ')

  return (
    <section className="card allocation-preview">
      <div className="preview-heading">
        <Route size={22} aria-hidden />
        <h2>Smart Allocation Preview</h2>
        <span>{labels[resource]}</span>
      </div>
      <p>
        {count ? (
          <>
            <strong>{fmt(count)} {count === 1 ? 'village needs' : 'villages need'} assistance.</strong>
            {' '}{names} {count === 1 ? 'has' : 'have'} the highest priority.
          </>
        ) : 'No villages need additional supplies for this resource.'}
      </p>
      <dl>
        <div><dt>Warehouse stock</dt><dd>{fmt(stock)} {unit}</dd></div>
        <div><dt>Village shortage</dt><dd>{fmt(shortage)} {unit}</dd></div>
        <div><dt>Potential coverage</dt><dd>{percent(coverage)}</dd></div>
        <div><dt>Unmet demand</dt><dd>{fmt(unmet)} {unit}</dd></div>
      </dl>
      <Link to="/allocation" className="btn primary">
        Open Smart Allocation <ArrowRight size={17} aria-hidden />
      </Link>
    </section>
  )
}

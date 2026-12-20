import { ChartPie, PackageMinus, Route, TriangleAlert, Warehouse } from 'lucide-react'
import type { AllocationRun } from '../../types/allocation'
import { fmt, percent, units } from '../../utils/resources'

export function AllocationStats({ run }: { run: AllocationRun }) {
  const { scenario, shortage, allocated, remaining, coverage } = run
  const unit = units[scenario.resource]
  const metrics = [
    { title: 'Total shortage', icon: PackageMinus, value: fmt(shortage), unit },
    { title: 'Available stock', icon: Warehouse, value: fmt(scenario.stock), unit },
    { title: 'Recommended', icon: Route, value: fmt(allocated), unit },
    { title: 'Unmet demand', icon: TriangleAlert, value: fmt(remaining), unit },
    { title: 'Coverage', icon: ChartPie, value: percent(coverage), unit: '' },
  ]
  return (
    <section className="allocation-stats" aria-label="Allocation summary" aria-live="polite">
      {metrics.map(({ title, icon: Icon, value, unit }) => (
        <article className={remaining > 0 && title === 'Unmet demand' ? 'card unmet' : 'card'} key={title}>
          <h2><Icon size={16} aria-hidden /> {title}</h2>
          <p className={value.length > 8 ? 'long-quantity' : undefined}>{value} <span>{unit}</span></p>
          {title === 'Coverage' && coverage !== null && (
            <span className="value-track" aria-hidden><span style={{ width: coverage + '%' }} /></span>
          )}
        </article>
      ))}
    </section>
  )
}

import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useSimulation } from '../../hooks/useSimulation'
import type { AllocationRun, AllocationRow } from '../../types/allocation'
import { strategyLabels } from '../../utils/allocation'
import { fmt, labels, units } from '../../utils/resources'
import { EmptyState } from '../ui/EmptyState'

const series = [
  { field: 'shortage', label: 'Original shortage', color: 'var(--original-ink)' },
  { field: 'allocated', label: 'Recommended allocation', color: 'var(--available-ink)' },
  { field: 'remaining', label: 'Remaining shortage', color: 'var(--required-ink)' },
] as const
const axis = { tickLine: false, axisLine: false, tick: { fill: 'var(--muted)', fontSize: 12, fontWeight: 610 } }
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 })

function QuantityTooltip({ row, unit }: { row: AllocationRow, unit: string }) {
  return (
    <div role="status" className="chart-tooltip">
      <strong>{row.village.name}</strong>
      {series.map(({ field, label }) => (
        <p key={field}>{label} <b>{fmt(row[field])} {unit}</b></p>
      ))}
    </div>
  )
}

export function AllocationChart({ run }: { run: AllocationRun }) {
  const { villages } = useSimulation()
  const { rows, scenario } = run
  const { resource, strategy, isolationDays } = scenario
  const unit = units[resource]
  return (
    <section className="card allocation-chart">
      <div className="allocation-toolbar">
        <div>
          <h2>Allocation by Village</h2>
          <p className="muted">
            {labels[resource]} ({unit}) · {strategyLabels[strategy]} · {isolationDays === null
              ? 'Stored isolation periods' : `${fmt(isolationDays)} ${isolationDays === 1 ? 'day' : 'days'} of isolation`}
          </p>
        </div>
        <div className="allocation-key">
          {series.map(({ field, label, color }) => (
            <span key={field}><i style={{ background: color }} />{label}</span>
          ))}
        </div>
      </div>
      {rows.length ? (
        <div className="allocation-scroll">
          <div style={{ minWidth: 45 + rows.length * (rows.some(row => row.village.name.length > 7) ? 65 : 52) }}>
            <BarChart responsive style={{ width: '100%', height: '100%' }}
              data={rows} barCategoryGap="12%" barGap="2.5%"
              title={`${labels[resource]} shortages and allocations (${unit})`}
              margin={{ top: 10, bottom: 0, left: 0, right: 1 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
              <XAxis {...axis} dataKey="village.name" tickMargin={10} interval={0}
                tickFormatter={(name: string) => name.length > 8 ? name.slice(0, 7) + '…' : name} />
              <YAxis {...axis} width="auto" tickMargin={9} tickCount={5}
                tickFormatter={(value: number) => value >= 10000 ? compact.format(value) : fmt(value)} />
              <Tooltip isAnimationActive={false} cursor={{ fill: 'var(--chart-cursor)', radius: 6 }}
                content={({ active, activeIndex }) => {
                  const row = rows[Number(activeIndex)]
                  return active && row ? <QuantityTooltip row={row} unit={unit} /> : null
                }} />
              {series.map(({ field, label, color }) => (
                <Bar key={field} dataKey={field} name={label} fill={color}
                  maxBarSize={40} radius={[6, 6, 0, 0]} isAnimationActive={false} />
              ))}
            </BarChart>
          </div>
        </div>
      ) : (
        <EmptyState title={villages.length ? 'No shortage' : 'No village records'}
          description={villages.length ? 'All villages have enough stock for this scenario.' : 'Add a village to calculate demand.'}
          action={!villages.length && <Link className="btn" to="/inventory">Open Village Inventory</Link>} />
      )}
    </section>
  )
}

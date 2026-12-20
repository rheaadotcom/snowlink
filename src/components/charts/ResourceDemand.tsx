import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useSimulation } from '../../hooks/useSimulation'
import { assess } from '../../utils/calculations'
import { fmt, labels, units } from '../../utils/resources'
import { EmptyState } from '../ui/EmptyState'
import { ResourceSelector } from '../ui/ResourceSelector'
import { ChartCard } from './ChartCard'

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 })
const axis = { tickLine: false, axisLine: false, tick: { fill: 'var(--muted)', fontWeight: 610, fontSize: 12 } }

export function ResourceDemand() {
  const { villages, resource } = useSimulation()
  const unit = units[resource]
  const data = villages.map(village => ({ name: village.name, ...assess(village, resource) }))

  return (
    <ChartCard title="Resource Demand" action={<ResourceSelector />}>
      {!data.length ? (
        <EmptyState title="No demand to compare" description="Add a village in Village Inventory to see its resource needs." />
      ) : (
        <>
          <div className="demand-legend">
            <span><i className="available-dot" />Available ({unit})</span>
            <span><i className="required-dot" />Required ({unit})</span>
          </div>
          <div className="demand-scroll">
            <div className="demand-plot" style={{ minWidth: 40 + data.length * 54 }}>
              <BarChart
                responsive
                style={{ width: '100%', height: '100%' }}
                data={data}
                title={`Available and required ${labels[resource].toLowerCase()} by village (${unit})`}
                margin={{ top: 10, bottom: 0, left: 0, right: 1 }}
                barGap={5}
                barCategoryGap="16%"
              >
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  {...axis}
                  dataKey="name"
                  tickMargin={10}
                  interval={0}
                  tickFormatter={(name: string) => name.length > 7 ? name.slice(0, 6) + '…' : name}
                />
                <YAxis
                  {...axis}
                  tickFormatter={(value: number) => value >= 10000 ? compact.format(value) : fmt(value)}
                  width="auto"
                  tickMargin={9}
                  tickCount={5}
                />
                <Tooltip
                  isAnimationActive={false}
                  cursor={{ fill: 'var(--chart-cursor)', radius: 6 }}
                  content={({ active, activeIndex }) => {
                    const row = data[Number(activeIndex)]
                    if (!active || !row) return null
                    return (
                      <div role="status" className="chart-tooltip">
                        <strong>{row.name}</strong>
                        <p>Available <b>{fmt(row.available)} {unit}</b></p>
                        <p>Required <b>{fmt(row.required)} {unit}</b></p>
                        <p>Shortage <b>{fmt(row.shortage)} {unit}</b></p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="available" fill="var(--available-ink)" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                <Bar dataKey="required" fill="var(--required-ink)" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
              </BarChart>
            </div>
          </div>
        </>
      )}
    </ChartCard>
  )
}

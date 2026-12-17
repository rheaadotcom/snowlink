import { Pie, PieChart, Tooltip } from 'recharts'
import { useSimulation } from '../../hooks/useSimulation'
import type { AllocationResult } from '../../types'
import { fmt, labels, percent, units } from '../../utils/resources'
import { ChartCard } from './ChartCard'

export function PotentialCoverage({ result }: { result: AllocationResult }) {
  const { resource } = useSimulation()
  const { stock, shortage, coverage, unmet } = result
  const unit = units[resource]
  const covered = Math.min(stock, shortage)
  const slices = coverage === null
    ? [{ name: 'No shortage', value: 1, fill: '#ececf1' }]
    : [
        { name: 'Potential coverage', value: covered, fill: 'var(--available-ink)' },
        { name: 'Unmet demand', value: unmet, fill: '#ded7ef' },
      ].filter(slice => slice.value > 0)

  return (
    <ChartCard title="Potential Allocation Coverage">
      <div className="coverage-plot">
        <PieChart width={172} height={172} title={`${labels[resource]} potential coverage – ${percent(coverage)}`}>
          <Pie
            data={slices}
            dataKey="value"
            stroke="none"
            outerRadius={84}
            innerRadius={64}
            startAngle={90}
            endAngle={-270}
            cornerRadius={5}
            paddingAngle={2}
            isAnimationActive={false}
          />
          {coverage !== null && (
            <Tooltip
              isAnimationActive={false}
              allowEscapeViewBox={{ x: true }}
              content={({ active, payload }) => active && payload[0] && (
                <div role="status" className="overview-tooltip">
                  {payload[0].name}
                  <p><b>{fmt(Number(payload[0].value))} {unit}</b></p>
                </div>
              )}
            />
          )}
        </PieChart>
        <div className="coverage-center">
          <strong className={coverage === null ? 'no-shortage' : ''}>{percent(coverage)}</strong>
          <span>{labels[resource]}</span>
        </div>
      </div>
      <dl className="coverage-breakdown">
        <div><dt>Warehouse stock</dt><dd>{fmt(stock)} {unit}</dd></div>
        <div><dt>Total shortage</dt><dd>{fmt(shortage)} {unit}</dd></div>
        <div><dt>Remaining unmet demand</dt><dd>{fmt(unmet)} {unit}</dd></div>
      </dl>
    </ChartCard>
  )
}

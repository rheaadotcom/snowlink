import type { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function ChartCard({ title, action, children }: ChartCardProps) {
  return (
    <section className="card overview-chart">
      <div className="chart-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

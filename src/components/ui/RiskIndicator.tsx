import type { RiskLevel } from '../../types'

export function RiskIndicator({ risk }: { risk: RiskLevel }) {
  return <span className="risk-indicator" data-risk={risk}>{risk}</span>
}

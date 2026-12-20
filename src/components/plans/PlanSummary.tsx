import { useState } from 'react'
import { BadgeCheck, Check, CircleAlert, Clock3, Download, Save } from 'lucide-react'
import type { AllocationRun, SavedPlan } from '../../types/allocation'
import { EngineBadge, EngineStatus } from '../ui/EngineStatus'
import { useAllocation } from '../../hooks/useAllocation'
import { downloadCsv } from '../../services/allocationService'
import { strategyLabels } from '../../utils/allocation'
import { duration, fmt, labels, percent, units } from '../../utils/resources'
import { InventoryDialog } from '../inventory/InventoryDialog'
import { ResourceIcon } from '../inventory/StockFields'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

function reviewStatus(plan?: SavedPlan) {
  if (plan?.stale) return 'Outdated'
  if (plan?.approvedAt) return 'Approved'
  return plan ? 'Pending approval' : 'Draft'
}

export function PlanStatus({ plan }: { plan?: SavedPlan }) {
  const Icon = plan?.stale ? CircleAlert : plan?.approvedAt ? BadgeCheck : Clock3
  const status = reviewStatus(plan)
  return (
    <span className="ap-status" data-status={status}>
      <Icon size={14} aria-hidden />{status}
    </span>
  )
}

interface HistoryProps {
  value: string
  onChange: (id: string) => void
}

export function PlanHistory({ value, onChange }: HistoryProps) {
  const { plans } = useAllocation()
  if (!plans.length) return null
  return (
    <label className="ap-history">
      Saved plans ({plans.length})
      <select className="field" value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Current allocation</option>
        {plans.map(({ run: { scenario }, ...plan }, index) => (
          <option key={plan.id} value={plan.id}>
            #{plans.length - index} · {labels[scenario.resource]} · {strategyLabels[scenario.strategy]} · {fmt(scenario.stock)} {units[scenario.resource]} · {dateFormat.format(new Date(plan.savedAt))} · {reviewStatus(plans[index])}
          </option>
        ))}
      </select>
    </label>
  )
}

export function PlanSummary({ run, plan }: { run: AllocationRun, plan?: SavedPlan }) {
  const { savePlan, approvePlan, engine } = useAllocation()
  const [confirming, setConfirming] = useState(false)
  const { scenario, allocated, remaining, coverage, shortage, assisted } = run
  const { resource, stock, strategy, isolationDays, target } = scenario
  const unit = units[resource]
  const name = labels[resource]
  const canApprove = allocated > 0 && plan && !plan.stale && !plan.approvedAt

  return (
    <section className="card ap-summary" aria-label="Allocation plan">
      <div className="ap-heading">
        <div className="ap-heading-title">
          <ResourceIcon resource={resource} />
          <h2>{name} allocation</h2>
          {shortage > 0 && <PlanStatus plan={plan} />}
          {plan ? <EngineBadge source="browser" /> : <EngineStatus state={engine} />}
        </div>
        <div className="ap-actions">
          <button className="btn" disabled={!run.rows.length} onClick={() => downloadCsv(run)}>
            <Download size={16} aria-hidden />Export CSV
          </button>
          {allocated > 0 && !plan && (
            <button className="btn primary" onClick={savePlan}>
              <Save size={16} aria-hidden />Save plan
            </button>
          )}
          {canApprove && (
            <button className="btn primary" onClick={() => setConfirming(true)}>
              <Check size={17} aria-hidden />Approve plan
            </button>
          )}
        </div>
      </div>
      <p className="ap-scenario">
        {strategyLabels[strategy]}{strategy === 'balanced' && ` (${target}% target)`} · {fmt(stock)} {unit} simulated stock · {isolationDays === null ? 'Village isolation periods' : `${duration(isolationDays)} of isolation`}
      </p>
      <dl className="ap-totals">
        <div><dt>Original shortage</dt><dd>{fmt(shortage)} <span>{unit}</span></dd></div>
        <div><dt>Recommended</dt><dd>{fmt(allocated)} <span>{unit}</span></dd></div>
        <div><dt>Remaining demand</dt><dd>{fmt(remaining)} <span>{unit}</span></dd></div>
        <div><dt>Shortage reduction</dt><dd>{percent(coverage)}</dd></div>
      </dl>
      {plan && (
        <p className="ap-timestamp">
          Reconstructed from the saved inputs in this browser. Saved <time dateTime={plan.savedAt}>{dateFormat.format(new Date(plan.savedAt))}</time>
          {plan.approvedAt && <> · Approved <time dateTime={plan.approvedAt}>{dateFormat.format(new Date(plan.approvedAt))}</time></>}
        </p>
      )}
      {shortage > 0 && allocated === 0 && (
        <p className="ap-outdated">
          No supplies could be allocated. Adjust the scenario in Smart Allocation before saving a plan.
        </p>
      )}
      {plan?.stale && (
        <p className="ap-outdated">
          Inventory or village records have changed. This saved plan is for reference only.
        </p>
      )}
      <p className="ap-disclosure">Plans and approvals stay in this browser. Approval leaves inventory unchanged and dispatches no supplies.</p>
      {confirming && plan && canApprove && (
        <InventoryDialog
          title="Approve this simulation plan?"
          description={`${name} · ${strategyLabels[strategy]}`}
          onClose={() => setConfirming(false)}
        >
          <div className="inventory-body ap-confirmation">
            <p>This recommendation covers {fmt(allocated)} {unit} across {fmt(assisted)} {assisted === 1 ? 'village' : 'villages'}, leaving {fmt(remaining)} {unit} of unmet demand.</p>
            <p>Approval is saved in this browser. No supplies will be dispatched and no inventory will change.</p>
          </div>
          <footer>
            <button className="btn" onClick={() => setConfirming(false)}>Cancel</button>
            <button className="btn primary" onClick={() => { approvePlan(plan.id); setConfirming(false) }}>
              Confirm approval
            </button>
          </footer>
        </InventoryDialog>
      )}
    </section>
  )
}

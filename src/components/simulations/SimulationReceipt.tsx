import { Check, Copy, Database, Server } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { SimulationReference } from '../../types/api'
import type { Scenario } from '../../types/allocation'
import { strategyLabels } from '../../utils/allocation'
import { duration, fmt, labels, units } from '../../utils/resources'
import { EngineBadge } from '../ui/EngineStatus'
import './simulations.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export function SnapshotDates({ reference }: { reference: SimulationReference }) {
  const expiry = new Date(reference.expiresAt * 1000)
  return (
    <div className="snapshot-dates">
      <span>Saved <time dateTime={reference.createdAt}>{dateFormat.format(new Date(reference.createdAt))}</time></span>
      <span>Expires <time dateTime={expiry.toISOString()}>{dateFormat.format(expiry)}</time></span>
    </div>
  )
}

export function SnapshotStorage({ storage }: Pick<SimulationReference, 'storage'>) {
  return storage === 'dynamodb'
    ? <span className="snapshot-storage"><Database size={14} aria-hidden />DynamoDB</span>
    : <span className="snapshot-storage local"><Server size={14} aria-hidden />Local test storage</span>
}

export function ScenarioSummary({ scenario }: { scenario: Scenario }) {
  const { resource, stock, strategy, isolationDays, target } = scenario
  return (
    <div className="snapshot-scenario">
      <strong>{labels[resource]} · {fmt(stock)} {units[resource]}</strong>
      <span>{strategyLabels[strategy]}{strategy === 'balanced' && ' · ' + target + '% target'}</span>
      <span>{isolationDays === null ? 'Isolation by village' : duration(isolationDays) + ' of isolation'}</span>
    </div>
  )
}

export function SimulationId({ id }: { id: string }) {
  const [feedback, setFeedback] = useState<'copied' | 'failed'>()
  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(undefined), feedback === 'copied' ? 2500 : 8000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setFeedback('copied')
    } catch {
      setFeedback('failed')
    }
  }

  return (
    <div className="snapshot-id">
      <code>{id}</code>
      <button className="btn" type="button" onClick={copy}>
        {feedback === 'copied' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
        <span aria-live="polite">{feedback === 'copied' ? 'Copied' : 'Copy ID'}</span>
      </button>
      {feedback === 'failed' && <p role="alert">Copy failed. Select the ID and copy it manually.</p>}
    </div>
  )
}

interface ReceiptProps {
  reference: SimulationReference
  remembered: boolean
}

export function SimulationReceipt({ reference, remembered }: ReceiptProps) {
  return (
    <div className="snapshot-receipt">
      <div className="snapshot-badges">
        <EngineBadge source={reference.source} />
        <SnapshotStorage storage={reference.storage} />
      </div>
      <ScenarioSummary scenario={reference.scenario} />
      <SnapshotDates reference={reference} />
      <div>
        <h3>Simulation ID</h3>
        <SimulationId key={reference.id} id={reference.id} />
      </div>
      <p className="muted">Keep this ID private. Anyone with it can view the simulation.
        {reference.storage === 'memory' && ' Local test storage clears when the server restarts.'}
      </p>
      {!remembered && <p role="alert">This browser couldn’t remember the ID. Copy it before closing.</p>}
    </div>
  )
}

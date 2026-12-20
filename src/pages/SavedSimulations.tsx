import { ArrowUpRight, Bookmark, CircleAlert, CloudOff, Download, History, LoaderCircle, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AllocationResults } from '../components/allocation/AllocationResults'
import { AllocationStats } from '../components/allocation/AllocationStats'
import {
  ScenarioSummary, SimulationId, SimulationReceipt, SnapshotDates, SnapshotStorage,
} from '../components/simulations/SimulationReceipt'
import { EmptyState } from '../components/ui/EmptyState'
import { EngineBadge } from '../components/ui/EngineStatus'
import { PageHeader } from '../components/ui/PageHeader'
import { useSnapshots } from '../hooks/useSnapshots'
import { downloadCsv } from '../services/allocationService'
import type { SimulationReference } from '../types/api'
import '../components/allocation/allocation.css'

interface HistoryProps {
  history: SimulationReference[]
  open: (id: string) => void
  busy: boolean
}

function SimulationHistory({ history, open, busy }: HistoryProps) {
  return (
    <section className="card snapshot-history">
      <h2><History size={19} aria-hidden />In this browser</h2>
      {history.length ? (
        <>
          <p className="muted">IDs saved or opened here. Anyone with an ID can view the simulation.</p>
          <ul>
            {history.map(reference => (
              <li key={reference.id}>
                <ScenarioSummary scenario={reference.scenario} />
                <div>
                  <div className="snapshot-badges">
                    <EngineBadge source={reference.source} />
                    <SnapshotStorage storage={reference.storage} />
                  </div>
                  <SnapshotDates reference={reference} />
                </div>
                <SimulationId id={reference.id} />
                <button className="btn review-action" disabled={busy} onClick={() => open(reference.id)}>
                  Open <ArrowUpRight size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="No saved simulations yet"
          description="Save a scenario in Smart Allocation or open one by ID. This browser remembers the IDs for quick access."
          action={<Link className="btn" to="/allocation">Smart Allocation <ArrowUpRight size={16} aria-hidden /></Link>}
        />
      )}
    </section>
  )
}

export default function SavedSimulations() {
  const { enabled, state, history, open, reset } = useSnapshots()
  const [id, setId] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const busy = state.status === 'opening'

  useEffect(() => {
    if (state.status === 'opened') heading.current?.focus()
    if (state.status === 'error') feedback.current?.focus()
  }, [state.status])

  function lookup(value: string) {
    setId(value.trim())
    open(value.trim())
  }

  function closeReview() {
    reset()
    setId('')
    input.current?.focus()
  }

  return (
    <div className="stack allocation-workspace snapshots">
      <PageHeader
        title="Saved Simulations"
        description="Review past allocations without changing your current inventory."
      />
      <section className="card snapshot-lookup" aria-busy={busy}>
        {enabled ? (
          <div>
            <h2><Search size={19} aria-hidden />Open a simulation</h2>
            <p>Use a private ID within seven days of saving.</p>
          </div>
        ) : (
          <div>
            <h2><CloudOff size={19} aria-hidden />Cloud storage unavailable</h2>
            <p>This workspace runs locally. Opening a simulation by ID requires API mode.</p>
          </div>
        )}
        <form onSubmit={event => { event.preventDefault(); lookup(id) }}>
          <input
            ref={input} className="field" aria-label="Simulation ID" placeholder="Paste simulation ID"
            autoComplete="off" autoCapitalize="none" spellCheck={false}
            disabled={!enabled || busy} value={id}
            onChange={event => {
              setId(event.target.value)
              if (state.status !== 'idle') reset()
            }}
          />
          <button className="btn primary" disabled={!enabled || busy || !id.trim()} type="submit">
            {busy && <LoaderCircle size={16} className="snapshot-spinner" aria-hidden />}
            <span aria-live="polite">{busy ? 'Opening…' : 'Open by ID'}</span>
          </button>
        </form>
        {state.status === 'error' && (
          <div className="snapshot-alert" ref={feedback} role="alert" tabIndex={-1}>
            <CircleAlert size={18} aria-hidden />
            <div><strong>Couldn’t open this simulation</strong><p>{state.message}</p></div>
            <button className="btn" onClick={() => lookup(id)}>Retry</button>
          </div>
        )}
      </section>
      {state.status === 'opened' ? (
        <>
          <section className="card snapshot-review">
            <div className="allocation-toolbar">
              <h2 ref={heading} tabIndex={-1}>Saved allocation</h2>
              <div className="allocation-actions">
                <button className="btn" disabled={!state.run.rows.length} onClick={() => downloadCsv(state.run)}>
                  <Download size={16} aria-hidden />Export CSV
                </button>
                <button className="btn" onClick={closeReview}><X size={16} aria-hidden />Close review</button>
              </div>
            </div>
            <SimulationReceipt reference={state.reference} remembered={state.remembered} />
          </section>
          <AllocationStats run={state.run} />
          {state.run.rows.length ? <AllocationResults run={state.run} /> : (
            <section className="card">
              <EmptyState title="No shortage" description="There were no village shortfalls in this saved scenario." />
            </section>
          )}
        </>
      ) : enabled ? (
        <SimulationHistory history={history} busy={busy} open={lookup} />
      ) : (
        <section className="card snapshot-local">
          <h2>Keep a plan in this browser</h2>
          <p>Use <strong>Save plan</strong> in Action Plans to keep a recommendation for review and approval. Clearing browser data removes these plans.</p>
          <Link className="btn primary" to="/plans">Action Plans <ArrowUpRight size={16} aria-hidden /></Link>
        </section>
      )}
    </div>
  )
}

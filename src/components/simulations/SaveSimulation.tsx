import { Bookmark, CircleAlert, CircleCheck, CloudOff, LoaderCircle } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useSimulation } from '../../hooks/useSimulation'
import { useSnapshots } from '../../hooks/useSnapshots'
import type { Scenario } from '../../types/allocation'
import { ScenarioSummary, SimulationReceipt } from './SimulationReceipt'

interface SaveProps {
  scenario: Scenario
}

function SaveDialog({ scenario, close }: SaveProps & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { villages, warehouse } = useSimulation()
  const { enabled, state, save } = useSnapshots()
  const busy = state.status === 'saving'
  const failed = state.status === 'error'

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="snapshot-dialog"
      aria-labelledby="save-simulation-title"
      onCancel={event => busy ? event.preventDefault() : close()}
      onClick={event => { if (event.target === event.currentTarget && !busy) close() }}
    >
      <div>
        {!enabled ? (
          <>
            <h2 id="save-simulation-title"><CloudOff size={20} aria-hidden />Cloud storage unavailable</h2>
            <p>This workspace uses local-only storage. Save a plan in Action Plans to keep the results in this browser.</p>
            <footer>
              <button className="btn" onClick={close}>Close</button>
              <Link className="btn primary" to="/plans">Action Plans</Link>
            </footer>
          </>
        ) : state.status === 'saved' ? (
          <>
            <h2 id="save-simulation-title" role="status">
              <CircleCheck className="snapshot-success" size={21} aria-hidden />
              {state.reference.storage === 'dynamodb' ? 'Simulation saved to DynamoDB' : 'Simulation saved locally'}
            </h2>
            <SimulationReceipt reference={state.reference} remembered={state.remembered} />
            <footer>
              <button className="btn" onClick={close}>Close</button>
              <Link className="btn primary" to="/simulations">Saved Simulations</Link>
            </footer>
          </>
        ) : (
          <>
            <h2 id="save-simulation-title"><Bookmark size={20} aria-hidden />Save this simulation?</h2>
            <ScenarioSummary scenario={scenario} />
            <p>The API will recalculate and save the last applied scenario for up to seven days.
              Your inventory stays unchanged and no supplies are dispatched.</p>
            <p><strong>Use synthetic data only.</strong> Anyone with the ID can view the simulation.</p>
            {failed && (
              <div className="snapshot-alert" role="alert">
                <CircleAlert size={18} aria-hidden />
                <div><strong>Save not confirmed</strong><p>{state.message}</p></div>
              </div>
            )}
            <footer>
              <button className="btn" disabled={busy} onClick={close}>Cancel</button>
              <button className="btn primary" disabled={busy} onClick={() => save({ villages, warehouse, scenario })}>
                {busy && <LoaderCircle className="snapshot-spinner" size={16} aria-hidden />}
                <span aria-live="polite">{busy ? 'Saving…' : failed ? 'Retry' : 'Confirm save'}</span>
              </button>
            </footer>
          </>
        )}
      </div>
    </dialog>
  )
}

export function SaveSimulation({ scenario }: SaveProps) {
  const [show, setShow] = useState(false)
  return (
    <>
      <button className="btn primary" aria-haspopup="dialog" onClick={() => setShow(true)}>
        <Bookmark size={16} aria-hidden /> Save Simulation
      </button>
      {show && createPortal(<SaveDialog scenario={scenario} close={() => setShow(false)} />, document.body)}
    </>
  )
}

import { remoteApi } from '../services/api'
import { useState } from 'react'
import { Database, FlaskConical, Info, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { RiskIndicator } from '../components/ui/RiskIndicator'
import { useSimulation } from '../hooks/useSimulation'
import { riskOrder, thresholds } from '../utils/calculations'
import { percent } from '../utils/resources'
import './settings.css'

const high = percent(thresholds.high * 100)
const critical = percent(thresholds.critical * 100)
const ranges = {
  Critical: 'At least ' + critical + ' missing',
  High: high + ' to under ' + critical + ' missing',
  Moderate: 'Less than ' + high + ' missing',
  Sufficient: 'No shortage',
}

export default function Settings() {
  const [confirmReset, setConfirmReset] = useState(false)
  const { reset } = useSimulation()

  return (
    <div className="stack workspace-settings">
      <PageHeader title="Settings" description="Review how the simulation works and manage your local data." />
      <div className="settings-grid">
        <section className="card">
          <h2><FlaskConical size={20} aria-hidden />Simulation mode</h2>
          <p>
            SnowLink models winter isolation using synthetic data. Village names refer to real places.
            Population figures, inventory, daily use and isolation periods are fictional.
          </p>
          <p>
            The sample includes Mana, Harsil, Chitkul, Nako and Komic, plus a central warehouse.
            Edits and approvals are stored in this browser. Clearing site data removes them.
          </p>
          <p>
            {remoteApi
              ? 'API mode is configured for risk and allocation. Results show their source. You can switch to local calculations after a failed request.'
              : 'Local mode is active. All simulations run in this browser.'}
            {' '}Overview, inventory and saved plan history always use local data.
          </p>
          <p>
            {remoteApi
              ? 'Save Simulation sends a copy of your synthetic inputs to the API for recalculation and storage. Anyone with the ID can view the results for up to seven days.'
              : 'Cloud storage is unavailable in local mode. Use Action Plans to keep a plan in this browser.'}
            {' '}Clearing site data removes <Link to="/simulations">saved simulation IDs</Link> from this browser.
          </p>
          <Link to="/inventory" className="btn"><Database size={16} aria-hidden />Manage inventory</Link>
        </section>
        <section className="card">
          <h2>Risk thresholds</h2>
          <p>The simulation compares the shortfall with the quantity needed during isolation. The most severe resource rating sets the overall village risk.</p>
          <dl>
            {riskOrder.map(level => (
              <div key={level}>
                <dt><RiskIndicator risk={level} /></dt>
                <dd>{ranges[level]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <section className="card">
        <h2><Info size={20} aria-hidden />Prototype limitations</h2>
        <p>
          These rules are unvalidated and intended for demonstration only. They assume constant daily use
          with no resupply during isolation. SnowLink has no live weather, road or field data.
          Potential coverage reflects available warehouse stock. Deliveries require separate review and approval.
        </p>
      </section>
      <section className="card settings-reset">
        <div>
          <h2>Reset simulation data</h2>
          <p>Restore the original village records and warehouse stock. This will remove all local edits.</p>
        </div>
        <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={16} aria-hidden />Reset data
        </button>
      </section>
      {confirmReset && (
        <ConfirmDialog
          title="Reset simulation data?"
          description="All villages and warehouse quantities will be replaced with the original synthetic dataset. You cannot undo this change."
          confirmLabel="Reset data"
          onClose={() => setConfirmReset(false)}
          onConfirm={() => { reset(); setConfirmReset(false) }}
        />
      )}
    </div>
  )
}

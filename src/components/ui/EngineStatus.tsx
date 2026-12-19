import { CircleAlert, Cloud, LoaderCircle, Monitor, RotateCcw, Server } from 'lucide-react'
import type { EngineState } from '../../hooks/useEngine'
import './engine-status.css'

type EngineSource = Extract<EngineState, { status: 'ready' }>['source']

const engines = {
  browser: { icon: Monitor, label: 'Local engine' },
  'local-api': { icon: Server, label: 'Local API' },
  'aws-lambda': { icon: Cloud, label: 'AWS Lambda' },
}

export function EngineBadge({ source }: { source: EngineSource }) {
  const { icon: Icon, label } = engines[source]
  return (
    <span className="engine-badge" data-source={source}>
      <Icon size={14} aria-hidden />
      <span className="sr-only">Calculated by </span>{label}
    </span>
  )
}

export function EngineStatus({ state }: { state: EngineState }) {
  if (state.status === 'loading') {
    return (
      <div role="status" className="card engine-feedback">
        <LoaderCircle className="engine-spinner" size={20} aria-hidden />
        Calculating with the API…
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <section className="card engine-feedback">
        <CircleAlert size={20} aria-hidden />
        <div role="alert">
          <h3>Couldn’t load simulation results</h3>
          <p className="muted">{state.message}</p>
        </div>
        <div className="engine-actions">
          <button className="btn primary" type="button" onClick={state.retry}>
            <RotateCcw size={15} aria-hidden /> Retry
          </button>
          <button className="btn" type="button" onClick={state.useLocal}>
            <Monitor size={15} aria-hidden /> Use local engine
          </button>
        </div>
      </section>
    )
  }

  if (state.source === 'browser' && state.retry) {
    return (
      <span className="engine-actions">
        <span className="engine-badge" data-source="fallback" role="status">
          <Monitor size={14} aria-hidden /> Local fallback
        </span>
        <button className="engine-retry" type="button" onClick={state.retry}>
          <RotateCcw size={14} aria-hidden /> Retry API
        </button>
      </span>
    )
  }

  return <EngineBadge source={state.source} />
}

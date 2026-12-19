import { useEffect, useRef, useState } from 'react'
import type { AllocationInput, SavedSimulation, SimulationReference } from '../types/api'
import { ApiFailure, remoteApi } from '../services/api'
import { readHistory, remember } from '../services/simulationHistory'

type SnapshotState =
  | { status: 'idle' | 'saving' | 'opening' }
  | { status: 'error'; message: string }
  | { status: 'saved'; reference: SimulationReference; remembered: boolean }
  | ({ status: 'opened'; remembered: boolean } & SavedSimulation)

function initialHistory() {
  try {
    return remoteApi ? readHistory(remoteApi.historyKey) : []
  } catch {
    // An invalid API base is surfaced on the user's first explicit action.
    return []
  }
}

export function useSnapshots() {
  const [history, setHistory] = useState(initialHistory)
  const [state, setState] = useState<SnapshotState>({ status: 'idle' })
  const pending = useRef<AbortController | null>(null)

  useEffect(() => () => {
    pending.current?.abort()
    pending.current = null
  }, [])

  function reset() {
    pending.current?.abort()
    pending.current = null
    setState({ status: 'idle' })
  }

  async function execute(action: AllocationInput | string) {
    if (!remoteApi || pending.current) return
    const controller = new AbortController()
    const { signal } = controller
    pending.current = controller
    setState({ status: typeof action === 'string' ? 'opening' : 'saving' })
    try {
      const result = typeof action === 'string'
        ? await remoteApi.openSimulation(action.trim(), signal)
        : { reference: await remoteApi.saveSimulation(action, signal) }
      if (signal.aborted) return
      const saved = remember(remoteApi.historyKey, result.reference)
      setHistory(saved.history)
      setState('run' in result
        ? { status: 'opened', ...result, remembered: saved.remembered }
        : { status: 'saved', reference: result.reference, remembered: saved.remembered })
    } catch (error) {
      if (signal.aborted) return
      const message = error instanceof ApiFailure ? error.message : 'Simulation storage is unavailable.'
      setState({ status: 'error', message })
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }

  return {
    enabled: !!remoteApi, history, state, reset,
    save: (input: AllocationInput) => { void execute(input) },
    open: (id: string) => { void execute(id) },
  }
}

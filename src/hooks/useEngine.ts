import { useEffect, useMemo, useState } from 'react'
import { ApiFailure } from '../services/api'
import type { ApiResult, ApiSource } from '../types/api'

export type EngineState =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void; useLocal: () => void }
  | { status: 'ready'; source: 'browser' | ApiSource; retry?: () => void }

type EngineResult<T> =
  | { state: Extract<EngineState, { status: 'ready' }>; data: T }
  | { state: Exclude<EngineState, { status: 'ready' }>; data: undefined }

type Attempt<I, T> = { input: I; attempt: number } & (
  | { reply: ApiResult<T> }
  | { error: string }
)

// Inputs and functions must be referentially stable. A completed response is
// usable only for its own inputs and retry attempt. Never show a stale run.
export function useEngine<I, T>(
  input: I, calculate: (value: I) => T,
  request?: (value: I, signal: AbortSignal) => Promise<ApiResult<T>>,
): EngineResult<T> {
  const [attempt, setAttempt] = useState(0)
  const [offline, setOffline] = useState(false)
  const [completed, setCompleted] = useState<Attempt<I, T>>()
  const local = useMemo(() => !request || offline ? calculate(input) : undefined, [input, calculate, request, offline])

  useEffect(() => {
    if (!request || offline) return
    const controller = new AbortController()
    const { signal } = controller
    // Skip a mount cancelled in the same tick (including React StrictMode).
    queueMicrotask(async () => {
      if (signal.aborted) return
      try {
        const reply = await request(input, signal)
        if (!signal.aborted) setCompleted({ input, attempt, reply })
      } catch (error) {
        if (signal.aborted) return
        const message = error instanceof ApiFailure ? error.message : 'Unable to process the API results.'
        setCompleted({ input, attempt, error: message })
        controller.abort()
      }
    })
    return () => controller.abort()
  }, [input, request, attempt, offline])

  function retry() {
    setOffline(false)
    setAttempt(count => count + 1)
  }

  if (local !== undefined) {
    return { data: local, state: { status: 'ready', source: 'browser', retry: offline ? retry : undefined } }
  }
  if (!completed || completed.input !== input || completed.attempt !== attempt) {
    return { data: undefined, state: { status: 'loading' } }
  }
  if ('error' in completed) {
    return { data: undefined, state: {
      status: 'error', message: completed.error, retry, useLocal: () => setOffline(true),
    } }
  }
  return { data: completed.reply.data, state: { status: 'ready', source: completed.reply.source } }
}

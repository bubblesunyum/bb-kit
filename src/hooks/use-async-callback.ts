"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * An async function with its settling kept where the reader can see it.
 *
 * It hands back a `run` to call, the `status` of the latest run — `idle`,
 * `pending`, `resolved`, or `rejected` — and the `value` or `error` it settled
 * with. `run` settles exactly the way the function does, so a caller that
 * wants the answer inline can `await` it with `try/catch`, while a caller
 * that only renders can ignore the promise and read the state.
 *
 * Only the latest run settles the state. An earlier run that arrives after a
 * newer one started is stale and is dropped — its caller still gets its own
 * answer, but nothing on screen moves. The same guard covers unmount: a
 * promise cannot be cancelled, so a settle that arrives after the component
 * is gone is simply ignored rather than written nowhere.
 *
 * `run` keeps its identity across renders and always calls the function from
 * the latest render, so the function can be written inline — no `useCallback`
 * and no dependency list on the caller's side.
 *
 * `reset` puts everything back to `idle`, for the caller that reuses the hook
 * after a settle — a form that can be submitted again, a control that can be
 * retried.
 */
export function useAsyncCallback<TArgs extends readonly unknown[], TValue>(
  fn: (...args: TArgs) => Promise<TValue>,
): AsyncCallback<TArgs, TValue> {
  const [state, setState] = useState<Settled<TValue>>(IDLE)

  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })

  const runRef = useRef(0)
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const run = useCallback((...args: TArgs): Promise<TValue> => {
    const runId = ++runRef.current
    setState({ status: "pending", value: undefined, error: undefined })

    const tracked = (async (): Promise<TValue> => {
      try {
        const value = await fnRef.current(...args)
        if (mountedRef.current && runId === runRef.current) {
          setState({ status: "resolved", value, error: undefined })
        }
        return value
      } catch (error) {
        if (mountedRef.current && runId === runRef.current) {
          setState({ status: "rejected", value: undefined, error })
        }
        throw error
      }
    })()
    // A render-only caller ignores the promise, so the hook's own branch stays
    // handled — otherwise every failure through the blessed path surfaces as
    // an unhandledrejection. The promise handed back still settles as the
    // function did.
    void tracked.catch(() => {})
    return tracked
  }, [])

  const reset = useCallback(() => {
    ++runRef.current
    if (mountedRef.current) setState(IDLE)
  }, [])

  return { ...state, run, reset }
}

type AsyncCallback<TArgs extends readonly unknown[], TValue> = Settled<TValue> & {
  run: (...args: TArgs) => Promise<TValue>
  reset: () => void
}

type Settled<TValue> = {
  status: AsyncStatus
  value: TValue | undefined
  error: unknown
}

type AsyncStatus = "idle" | "pending" | "resolved" | "rejected"

const IDLE: Settled<never> = Object.freeze({
  status: "idle",
  value: undefined,
  error: undefined,
})

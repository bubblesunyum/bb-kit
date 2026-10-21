import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

import { useAsyncCallback } from "./use-async-callback"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("useAsyncCallback", () => {
  test("it starts idle, with nothing settled", () => {
    const { result } = renderHook(() => useAsyncCallback(() => Promise.resolve("hi")))

    expect(result.current.status).toBe("idle")
    expect(result.current.value).toBeUndefined()
    expect(result.current.error).toBeUndefined()
  })

  test("a run turns pending, then resolved with the value", async () => {
    const gate = deferred<string>()
    const { result } = renderHook(() => useAsyncCallback(() => gate.promise))

    let outcome!: Promise<string>
    act(() => {
      outcome = result.current.run()
    })
    expect(result.current.status).toBe("pending")

    await act(async () => {
      gate.resolve("done")
      await outcome
    })

    expect(result.current.status).toBe("resolved")
    expect(result.current.value).toBe("done")
    expect(result.current.error).toBeUndefined()
  })

  // The run settles like the function does, so a caller that wants the answer
  // inline gets it — the state is for the caller that only renders.
  test("the run hands the value to its own caller", async () => {
    const { result } = renderHook(() => useAsyncCallback(async (name: string) => `hi ${name}`))

    let value!: string
    await act(async () => {
      value = await result.current.run("there")
    })

    expect(value).toBe("hi there")
    expect(result.current.value).toBe("hi there")
  })

  test("a rejection lands as rejected, and the run rethrows to its caller", async () => {
    const gate = deferred<string>()
    const { result } = renderHook(() => useAsyncCallback(() => gate.promise))

    let outcome!: Promise<string>
    act(() => {
      outcome = result.current.run()
    })
    const settled = outcome.then(
      () => "fulfilled",
      (error: unknown) => error,
    )

    await act(async () => {
      gate.reject(new Error("nope"))
      await settled
    })

    expect(result.current.status).toBe("rejected")
    expect(result.current.value).toBeUndefined()
    expect(result.current.error).toEqual(new Error("nope"))
    await expect(outcome).rejects.toThrow("nope")
  })

  // The docstring blesses ignoring the promise and reading the state, so a
  // rejection with no caller-side handler must stay quiet on the global
  // scope — while the promise handed back still rejects for a caller that
  // does await it. The caller-side handler below attaches only after the
  // window where an unhandledrejection would have fired.
  test("a render-only caller that ignores the promise emits no unhandled rejection", async () => {
    const gate = deferred<string>()
    const { result } = renderHook(() => useAsyncCallback(() => gate.promise))

    const seen: unknown[] = []
    const onWindow = (event: PromiseRejectionEvent) => {
      seen.push(event.reason)
    }
    const onNode = (reason: unknown) => {
      seen.push(reason)
    }
    window.addEventListener("unhandledrejection", onWindow)
    process.on("unhandledRejection", onNode)
    try {
      let outcome!: Promise<string>
      act(() => {
        outcome = result.current.run()
      })

      await act(async () => {
        gate.reject(new Error("nope"))
      })
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
      })

      expect(seen).toEqual([])
      expect(result.current.status).toBe("rejected")
      expect(result.current.error).toEqual(new Error("nope"))
      await expect(outcome).rejects.toThrow("nope")
    } finally {
      window.removeEventListener("unhandledrejection", onWindow)
      process.off("unhandledRejection", onNode)
    }
  })

  test("a new run clears the last error", async () => {
    const first = deferred<string>()
    const second = deferred<string>()
    let calls = 0
    const { result } = renderHook(() =>
      useAsyncCallback(() => (++calls === 1 ? first : second).promise),
    )

    let outcome!: Promise<string>
    act(() => {
      outcome = result.current.run()
    })
    await act(async () => {
      first.reject(new Error("nope"))
      await outcome.catch(() => {})
    })
    expect(result.current.status).toBe("rejected")

    let retry!: Promise<string>
    act(() => {
      retry = result.current.run()
    })
    expect(result.current.status).toBe("pending")
    expect(result.current.error).toBeUndefined()

    await act(async () => {
      second.resolve("recovered")
      await retry
    })
    expect(result.current.status).toBe("resolved")
    expect(result.current.value).toBe("recovered")
  })

  // Two runs in flight is a race, not a queue — the screen follows the latest
  // call, and the earlier answer still reaches the caller that asked for it.
  test("only the last of overlapping runs settles the state", async () => {
    const calls: Array<Deferred<string>> = []
    const { result } = renderHook(() =>
      useAsyncCallback(() => {
        const gate = deferred<string>()
        calls.push(gate)
        return gate.promise
      }),
    )

    let stale!: Promise<string>
    let fresh!: Promise<string>
    act(() => {
      stale = result.current.run()
    })
    act(() => {
      fresh = result.current.run()
    })

    await act(async () => {
      calls[0]?.resolve("stale")
      await stale
    })
    expect(result.current.status).toBe("pending")
    expect(result.current.value).toBeUndefined()
    await expect(stale).resolves.toBe("stale")

    await act(async () => {
      calls[1]?.resolve("fresh")
      await fresh
    })
    expect(result.current.status).toBe("resolved")
    expect(result.current.value).toBe("fresh")
  })

  test("a stale rejection does not clobber the newer run", async () => {
    const calls: Array<Deferred<string>> = []
    const { result } = renderHook(() =>
      useAsyncCallback(() => {
        const gate = deferred<string>()
        calls.push(gate)
        return gate.promise
      }),
    )

    let stale!: Promise<string>
    let fresh!: Promise<string>
    act(() => {
      stale = result.current.run()
    })
    act(() => {
      fresh = result.current.run()
    })

    await act(async () => {
      calls[0]?.reject(new Error("stale"))
      await stale.catch(() => {})
    })
    expect(result.current.status).toBe("pending")
    expect(result.current.error).toBeUndefined()
    await expect(stale).rejects.toThrow("stale")

    await act(async () => {
      calls[1]?.resolve("fresh")
      await fresh
    })
    expect(result.current.status).toBe("resolved")
    expect(result.current.value).toBe("fresh")
  })

  // A promise cannot be cancelled, so a settle after unmount is dropped rather
  // than written nowhere — while its own caller still gets the answer.
  test("a settle after unmount is dropped, quietly", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {})
    const gate = deferred<string>()
    const { result, unmount } = renderHook(() => useAsyncCallback(() => gate.promise))

    let outcome!: Promise<string>
    act(() => {
      outcome = result.current.run()
    })
    unmount()

    await act(async () => {
      gate.resolve("late")
      await outcome
    })

    await expect(outcome).resolves.toBe("late")
    expect(errors).not.toHaveBeenCalled()
  })

  test("reset puts everything back to idle", async () => {
    const { result } = renderHook(() => useAsyncCallback(async () => "done"))

    await act(async () => {
      await result.current.run()
    })
    expect(result.current.status).toBe("resolved")

    act(() => {
      result.current.reset()
    })
    expect(result.current.status).toBe("idle")
    expect(result.current.value).toBeUndefined()
    expect(result.current.error).toBeUndefined()
  })

  // Stable `run` with the function read fresh each render: the function can be
  // written inline and the caller still answers with the latest one.
  test("run keeps its identity while the function stays current", async () => {
    const { result, rerender } = renderHook(({ fn }) => useAsyncCallback(fn), {
      initialProps: { fn: () => Promise.resolve("first") },
    })
    const firstRun = result.current.run

    rerender({ fn: () => Promise.resolve("second") })
    expect(result.current.run).toBe(firstRun)

    let value!: string
    await act(async () => {
      value = await result.current.run()
    })
    expect(value).toBe("second")
  })
})

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

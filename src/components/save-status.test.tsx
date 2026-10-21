import { act, render, screen } from "@testing-library/react"
import { renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, test } from "vitest"

import { useAsyncCallback } from "../hooks/use-async-callback"
import { SaveStatus } from "./save-status"

type Status = Parameters<typeof SaveStatus>[0]["status"]

const STATUSES: readonly Status[] = ["idle", "pending", "resolved", "rejected"]

describe("the save status", () => {
  test("it holds the same 12px out-of-flow slot in every state, so nothing around it moves", () => {
    render(
      <>
        {STATUSES.map((status) => (
          <SaveStatus key={status} status={status} data-testid={`slot-${status}`} />
        ))}
      </>,
    )

    const slots = STATUSES.map((status) => screen.getByTestId(`slot-${status}`))
    for (const slot of slots) {
      expect(slot).toHaveAttribute("data-slot", "save-status")
      expect(slot).toHaveClass("absolute", "right-full", "size-3")
    }
    const [first, ...rest] = slots.map((slot) => slot.getAttribute("class"))
    for (const classes of rest) {
      expect(classes).toBe(first)
    }
  })

  test("idle keeps the dot node invisible rather than unmounting it, so the first save morphs", () => {
    const { dot } = show("idle")

    expect(dot()).toHaveClass("opacity-0")
    expect(dot()).not.toHaveClass("animate-pulse")
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })

  test("pending pulses the primary dot", () => {
    const { dot } = show("pending")

    expect(dot()).toHaveClass("bg-primary", "animate-pulse", "motion-reduce:animate-none")
    expect(dot()).toHaveClass("opacity-100")
    expect(screen.getByRole("status")).toHaveTextContent("Saving…")
  })

  test("resolved parks the dot and shows the success check", () => {
    const { dot, check } = show("resolved")

    expect(dot()).toHaveClass("opacity-0", "scale-40")
    expect(check()).toHaveClass("text-success", "opacity-100", "scale-100")
    expect(screen.getByRole("status")).toHaveTextContent("Saved")
  })

  test("rejected parks both glyphs and pulls the caller retry into the slot", () => {
    const { dot, check, retry } = show(
      "rejected",
      <button type="button">Retry</button>,
    )

    expect(dot()).toHaveClass("opacity-0")
    expect(check()).toHaveClass("opacity-0")
    expect(retry()).toHaveClass("-m-3", "pointer-events-auto")
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible()
    expect(screen.getByRole("status")).toHaveTextContent("Save failed")
  })

  test("the retry action mounts only on failure", () => {
    const { rerender } = render(
      <SaveStatus status="pending" data-testid="slot">
        <button type="button">Retry</button>
      </SaveStatus>,
    )
    expect(screen.getByTestId("slot").querySelector('[data-slot="save-status-retry"]')).toBeNull()

    rerender(
      <SaveStatus status="rejected" data-testid="slot">
        <button type="button">Retry</button>
      </SaveStatus>,
    )
    const root = screen.getByTestId("slot")
    expect(root.querySelector('[data-slot="save-status-retry"]')).not.toBeNull()
  })

  test("the morph stills under reduced motion in every state", () => {
    render(
      <>
        {STATUSES.map((status) => (
          <SaveStatus key={status} status={status} data-testid={`morph-${status}`} />
        ))}
      </>,
    )

    for (const status of STATUSES) {
      const root = screen.getByTestId(`morph-${status}`)
      expect(root.querySelector('[data-slot="save-status-dot"]')).toHaveClass(
        "motion-reduce:transition-none",
      )
      expect(root.querySelector('[data-slot="save-status-check"]')).toHaveClass(
        "motion-reduce:transition-none",
      )
    }
  })

  test("the glyphs are decorative — the live region carries the state", () => {
    const { dot, check } = show("resolved")

    expect(dot()).toHaveAttribute("aria-hidden", "true")
    expect(check()).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByRole("status")).toBeInTheDocument()
  })

  test("it carries a data-slot, merges className, and passes the rest through", () => {
    render(<SaveStatus status="idle" data-testid="slot" id="title-save" className="ml-2" />)

    const slot = screen.getByTestId("slot")
    expect(slot).toHaveAttribute("id", "title-save")
    expect(slot).toHaveClass("size-3", "ml-2")
  })

  test("it reads useAsyncCallback's status straight, without reshaping it", () => {
    const gate = deferred<string>()
    const { result } = renderHook(() => useAsyncCallback(() => gate.promise))
    const { rerender } = render(<SaveStatus status={result.current.status} data-testid="slot" />)

    expect(screen.getByRole("status")).toBeEmptyDOMElement()

    act(() => {
      void result.current.run()
    })
    rerender(<SaveStatus status={result.current.status} data-testid="slot" />)

    const root = screen.getByTestId("slot")
    expect(root.querySelector('[data-slot="save-status-dot"]')).toHaveClass("animate-pulse")
    expect(screen.getByRole("status")).toHaveTextContent("Saving…")
  })
})

/* One status on screen, with its glyphs picked out by data-slot — the inner
   nodes are parts, not exports, so they carry no test ids of their own. */
function show(status: Status, children?: ReactNode) {
  render(
    <SaveStatus status={status} data-testid="slot">
      {children}
    </SaveStatus>,
  )
  const root = screen.getByTestId("slot")
  const pick = (slot: string) => {
    const node = root.querySelector(`[data-slot="${slot}"]`)
    if (!node) throw new Error(`missing node ${slot}`)
    return node
  }
  return {
    root,
    dot: () => pick("save-status-dot"),
    check: () => pick("save-status-check"),
    retry: () => pick("save-status-retry"),
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((inner) => {
    resolve = inner
  })
  return { promise, resolve }
}

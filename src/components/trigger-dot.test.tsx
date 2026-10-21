import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { TriggerDot } from "./trigger-dot"

describe("the trigger dot", () => {
  test("it is a 6px round primary dot with a 2px card ring at the top-right", () => {
    render(<TriggerDot data-testid="dot" />)

    const dot = screen.getByTestId("dot")
    expect(dot).toHaveAttribute("data-slot", "trigger-dot")
    expect(dot).toHaveClass(
      "absolute",
      "top-1",
      "right-1",
      "size-1.5",
      "rounded-full",
      "bg-primary",
      "ring-2",
      "ring-card",
    )
  })

  test("it is decorative — the trigger itself reports the state", () => {
    render(<TriggerDot data-testid="dot" />)

    expect(screen.getByTestId("dot")).toHaveAttribute("aria-hidden", "true")
  })

  test("an off-surface caller recolors the ring through className", () => {
    render(<TriggerDot data-testid="dot" className="ring-page" />)

    const dot = screen.getByTestId("dot")
    expect(dot).toHaveClass("ring-page")
    expect(dot).not.toHaveClass("ring-card")
    expect(dot).toHaveClass("ring-2")
  })

  test("it carries a data-slot and passes the rest through", () => {
    render(<TriggerDot data-testid="dot" id="notes-dot" />)

    expect(screen.getByTestId("dot")).toHaveAttribute("id", "notes-dot")
  })
})

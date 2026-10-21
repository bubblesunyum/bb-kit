import { render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { StatusBadge } from "./status-badge"

describe("what a StatusBadge is", () => {
  test("it is a plain span, with none of Badge's pressable half", () => {
    render(<StatusBadge>Live</StatusBadge>)

    const badge = screen.getByText("Live")
    expect(badge.tagName).toBe("SPAN")
    expect(badge).toHaveAttribute("data-slot", "status-badge")
    expect(badge).not.toHaveAttribute("aria-pressed")
    expect(badge.className).not.toMatch(/focus/)
    expect(badge.className).not.toMatch(/active:/)
  })

  test("it is quiet without being asked", () => {
    render(<StatusBadge>Draft</StatusBadge>)

    expect(screen.getByText("Draft")).toHaveClass("bg-muted", "text-quiet")
  })

  test("it carries the rest through", () => {
    render(<StatusBadge id="status-live">Live</StatusBadge>)

    expect(screen.getByText("Live")).toHaveAttribute("id", "status-live")
  })

  test("a caller cannot clobber the slot", () => {
    render(<StatusBadge data-slot="bogus">Live</StatusBadge>)

    expect(screen.getByText("Live")).toHaveAttribute("data-slot", "status-badge")
  })
})

describe("the four tones", () => {
  test("each is ink on its soft tint", () => {
    render(
      <>
        <StatusBadge tone="success">live</StatusBadge>
        <StatusBadge tone="caution">beta</StatusBadge>
        <StatusBadge tone="danger">down</StatusBadge>
        <StatusBadge tone="quiet">draft</StatusBadge>
      </>,
    )

    expect(screen.getByText("live")).toHaveClass("bg-success-soft", "text-success")
    expect(screen.getByText("beta")).toHaveClass("bg-caution-soft", "text-caution")
    expect(screen.getByText("down")).toHaveClass("bg-danger-soft", "text-danger")
    expect(screen.getByText("draft")).toHaveClass("bg-muted", "text-quiet")
  })

  test("it is a 2px near-rectangle, not Badge's pill", () => {
    render(<StatusBadge>Live</StatusBadge>)

    const badge = screen.getByText("Live")
    expect(badge).toHaveClass(
      "rounded-[2px]",
      "px-1.5",
      "py-[1.5px]",
      "text-[10px]",
      "font-semibold",
      "uppercase",
      "tracking-[0.08em]",
    )
    expect(badge).not.toHaveClass("rounded-full")
  })
})

describe("overriding", () => {
  test("className wins over what it sets", () => {
    render(<StatusBadge className="rounded-full normal-case">Live</StatusBadge>)

    const badge = screen.getByText("Live")
    expect(badge).toHaveClass("rounded-full", "normal-case")
    expect(badge).not.toHaveClass("rounded-[2px]")
    expect(badge).not.toHaveClass("uppercase")
  })
})

describe("a wrong guess at a tone", () => {
  test("it says so in the console rather than silently doing nothing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

    // @ts-expect-error the point of the test is the value the types forbid.
    render(<StatusBadge tone="info">x</StatusBadge>)

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('unknown StatusBadge\'s tone "info"'))
    warn.mockRestore()
  })
})

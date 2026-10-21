import { render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { Progress } from "./progress"

describe("what a Progress is", () => {
  test("it is a progressbar with the value wired for a screen reader", () => {
    render(<Progress value={60} />)

    const bar = screen.getByRole("progressbar")
    expect(bar).toHaveAttribute("aria-valuemin", "0")
    expect(bar).toHaveAttribute("aria-valuemax", "100")
    expect(bar).toHaveAttribute("aria-valuenow", "60")
    expect(bar).toHaveAttribute("aria-valuetext", "60%")
  })

  test("a caller-provided label reaches the screen reader instead", () => {
    render(<Progress value={1} max={4} getValueLabel={(value, max) => `${value} of ${max} steps`} />)

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "1 of 4 steps")
  })

  test("it paints a muted track with a primary fill", () => {
    render(<Progress value={60} />)

    expect(screen.getByRole("progressbar")).toHaveClass(
      "bg-muted",
      "h-2",
      "w-full",
      "overflow-hidden",
      "rounded-full",
    )
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveClass("bg-primary")
  })

  test("it carries data-slots and passes the rest through", () => {
    render(<Progress id="upload" value={60} />)

    const bar = screen.getByRole("progressbar")
    expect(bar).toHaveAttribute("data-slot", "progress")
    expect(bar).toHaveAttribute("id", "upload")
    expect(document.querySelector('[data-slot="progress-fill"]')).toBeInTheDocument()
  })
})

describe("working out its own percentage", () => {
  test("the fill width is value over max, never handed in", () => {
    const { rerender } = render(<Progress value={30} />)
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveStyle({ width: "30%" })

    rerender(<Progress value={1} max={4} />)
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveStyle({ width: "25%" })
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "4")
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "25%")
  })

  test("a value past either end clamps instead of reaching Radix", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    const { rerender } = render(<Progress value={150} />)
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveStyle({ width: "100%" })
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "complete")

    rerender(<Progress value={-20} />)
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveStyle({ width: "0%" })

    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  test("a max that is not a positive number falls back to 100", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    render(<Progress value={50} max={0} />)

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "100")
    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveStyle({ width: "50%" })
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  test("a value that is not a number is indeterminate, not an error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    render(<Progress value={NaN} />)

    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate")
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })
})

describe("indeterminate", () => {
  test("no value, or an explicit null, leaves the value unwired", () => {
    const { rerender } = render(<Progress />)

    const bar = screen.getByRole("progressbar")
    expect(bar).toHaveAttribute("data-state", "indeterminate")
    expect(bar).not.toHaveAttribute("aria-valuenow")
    expect(bar).not.toHaveAttribute("aria-valuetext")

    rerender(<Progress value={null} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate")
  })

  test("the whole fill pulses instead of claiming a position", () => {
    render(<Progress />)

    const fill = document.querySelector('[data-slot="progress-fill"]')
    expect(fill).toHaveClass("w-full", "animate-pulse", "motion-reduce:animate-none")
    expect(fill).not.toHaveStyle({ width: "30%" })
  })
})

describe("motion and overriding", () => {
  test("a determinate fill eases between widths and holds still under reduced motion", () => {
    render(<Progress value={60} />)

    expect(document.querySelector('[data-slot="progress-fill"]')).toHaveClass(
      "transition-[width]",
      "duration-200",
      "ease-standard",
      "motion-reduce:transition-none",
    )
  })

  test("className wins over what it sets", () => {
    render(<Progress value={60} className="h-4" />)

    const bar = screen.getByRole("progressbar")
    expect(bar).toHaveClass("h-4")
    expect(bar).not.toHaveClass("h-2")
  })
})

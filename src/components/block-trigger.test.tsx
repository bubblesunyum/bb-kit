import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import { AWKWARD } from "@/test/awkward-content"
import { BlockTrigger } from "./block-trigger"

describe("what a BlockTrigger is", () => {
  test("it is a real button element", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    expect(screen.getByRole("button", { name: "Field name" })).toBeInTheDocument()
  })

  test("it is always a button — triggers open things, never submit", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    expect(screen.getByRole("button")).toHaveAttribute("type", "button")
  })

  test("wiring wins over callers passing the same keys", () => {
    const hijack: Record<string, unknown> = { "aria-expanded": false, type: "submit", "data-slot": "hijack" }
    const { rerender } = render(
      <BlockTrigger open {...hijack}>
        Field name
      </BlockTrigger>,
    )

    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("aria-expanded", "true")
    expect(button).toHaveAttribute("type", "button")
    expect(button).toHaveAttribute("data-slot", "block-trigger")

    rerender(<BlockTrigger aria-expanded={true}>Field name</BlockTrigger>)
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false")
  })

  test("it carries data-slots and passes the rest through", () => {
    const onClick = vi.fn()
    render(
      <BlockTrigger id="field" onClick={onClick}>
        Field name
      </BlockTrigger>,
    )

    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("data-slot", "block-trigger")
    expect(button).toHaveAttribute("id", "field")
    expect(button.querySelector("[data-slot=block-trigger-chevron]")).toBeInTheDocument()

    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  // The shape that makes it a separate component from InlineTrigger (Rule 5):
  // a block box whose label wraps in place, with an inline chevron riding at
  // the end — not a flex row with the chevron stranded in its own column.
  test("it is a block with a wrapping label and an inline chevron", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toHaveClass("block", "w-full", "text-left", "wrap-anywhere")

    const chevron = button.querySelector("[data-slot=block-trigger-chevron]")
    expect(chevron).toHaveClass("inline", "align-[-1px]", "size-3")
  })

  // The glue that keeps the chevron off a line of its own: a nowrap span with
  // a non-breaking space, so an exactly-full last line carries its last word
  // down with the chevron instead of stranding the chevron alone. jsdom does
  // no layout, so this asserts the structure — the line-breaking itself is
  // proven by looking at the Wrapping story.
  test("the chevron is glued to the last word in a nowrap span", () => {
    render(<BlockTrigger className="max-w-52">Field name</BlockTrigger>)

    const chevron = screen.getByRole("button").querySelector("[data-slot=block-trigger-chevron]")
    const wrap = chevron?.parentElement
    expect(wrap).toHaveAttribute("data-slot", "block-trigger-chevron-wrap")
    expect(wrap).toHaveClass("whitespace-nowrap")
    expect(wrap?.textContent).toBe("\u00A0")
  })
})

describe("open", () => {
  test("it is closed without being asked", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("aria-expanded", "false")
    expect(button.querySelector("[data-slot=block-trigger-chevron]")).not.toHaveClass("rotate-180")
  })

  test("it reports expanded and turns the chevron", () => {
    render(<BlockTrigger open>Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("aria-expanded", "true")

    const chevron = button.querySelector("[data-slot=block-trigger-chevron]")
    expect(chevron).toHaveClass("rotate-180")
    expect(chevron).toHaveClass("transition-[color,transform]", "duration-150")
  })

  test("the chevron is decorative", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    const chevron = screen.getByRole("button").querySelector("[data-slot=block-trigger-chevron]")
    expect(chevron).toHaveAttribute("aria-hidden", "true")
  })
})

describe("hover wash and the focus ring", () => {
  test("the wash is ghost's, in quiet until pointed at", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toHaveClass("hover:bg-muted")

    const chevron = button.querySelector("[data-slot=block-trigger-chevron]")
    expect(chevron).toHaveClass("text-quiet", "group-hover:text-primary")
  })

  // :focus would put a ring on every mouse click.
  test("the ring is on focus-visible and never on focus", () => {
    render(<BlockTrigger>Field name</BlockTrigger>)

    const className = screen.getByRole("button").className
    expect(className).toContain("focus-visible:outline-2")
    expect(className).toContain("focus-visible:outline-focus-ring")
    expect(className).not.toMatch(/(^|\s)focus:/)
  })

  test("a disabled trigger cannot be pressed and stops reacting to the pointer", () => {
    render(<BlockTrigger disabled>Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toBeDisabled()
    expect(button).toHaveClass("disabled:pointer-events-none", "disabled:text-disabled-text")
  })

  test("the chevron dims with the trigger when disabled", () => {
    render(<BlockTrigger disabled>Field name</BlockTrigger>)

    const chevron = screen.getByRole("button").querySelector("[data-slot=block-trigger-chevron]")
    expect(chevron).toHaveClass("group-disabled:text-disabled-text")
  })
})

describe("a long label", () => {
  // No fixed height: a label longer than the space it was given grows the
  // trigger instead of spilling out of it, and the inline chevron follows.
  test("the height is unset, so a wrapping label grows the trigger", () => {
    render(<BlockTrigger className="max-w-52">{AWKWARD.longTitle}</BlockTrigger>)

    const button = screen.getByRole("button", { name: new RegExp(AWKWARD.longTitle.slice(0, 20)) })
    expect(button.className).not.toMatch(/(^|\s)(h|min-h)-\d/)
    expect(button.querySelector("[data-slot=block-trigger-chevron]")).toHaveClass("inline")
  })
})

describe("overriding it from outside", () => {
  test("className wins over what it sets", () => {
    render(<BlockTrigger className="rounded-none text-lg">Field name</BlockTrigger>)

    const button = screen.getByRole("button")
    expect(button).toHaveClass("rounded-none", "text-lg")
    expect(button).not.toHaveClass("rounded-md")
    expect(button).not.toHaveClass("text-sm")
  })
})

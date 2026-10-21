import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, test, vi } from "vitest"

import { InlineTrigger } from "./inline-trigger"

describe("what an InlineTrigger is", () => {
  test("it is a real button, collapsed until told otherwise", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    const trigger = screen.getByRole("button", { name: "Region" })
    expect(trigger).toHaveAttribute("type", "button")
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("open reports through aria-expanded, and wiring wins over callers", () => {
    const hijack: Record<string, unknown> = { "aria-expanded": false, type: "submit", "data-slot": "hijack" }
    const { rerender } = render(
      <InlineTrigger open {...hijack}>
        Region
      </InlineTrigger>,
    )

    const trigger = screen.getByRole("button")
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(trigger).toHaveAttribute("type", "button")
    expect(trigger).toHaveAttribute("data-slot", "inline-trigger")

    rerender(<InlineTrigger aria-expanded={true}>Region</InlineTrigger>)
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false")
  })

  test("every part carries a data-slot and the rest passes through", () => {
    render(
      <InlineTrigger id="region-pick" title="Pick a region">
        Region
      </InlineTrigger>,
    )

    const trigger = screen.getByRole("button")
    expect(trigger).toHaveAttribute("data-slot", "inline-trigger")
    expect(trigger).toHaveAttribute("id", "region-pick")
    expect(trigger.querySelector('[data-slot="inline-trigger-value"]')).toHaveTextContent("Region")
    expect(trigger.querySelector('[data-slot="inline-trigger-chevron"]')).toBeInTheDocument()
  })

  test("a click reaches the caller — the trigger owns no state", async () => {
    const onClick = vi.fn()
    render(<InlineTrigger onClick={onClick}>Region</InlineTrigger>)

    await userEvent.click(screen.getByRole("button"))

    expect(onClick).toHaveBeenCalled()
  })
})

describe("the hit-area trick", () => {
  test("padding and its cancelling margin are both unconditional", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    // 6px 8px of padding with matching -6px vertically and -4px
    // horizontally: the clickable box grows past the text while the line it
    // sits in keeps its shape.
    expect(screen.getByRole("button")).toHaveClass("px-2", "py-1.5", "-my-1.5", "-mx-1", "gap-1")
  })

  // The open wash and inset ring end 4px short of the neighbouring words, so
  // they fill the inter-word space instead of painting over the glyphs.
  // jsdom does no layout, so this asserts the geometry classes — the clearance
  // itself is proven by looking at the InASentence story.
  test("the open wash stops short of the neighbouring words", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    const trigger = screen.getByRole("button")
    expect(trigger).toHaveClass("-mx-1")
    expect(trigger).not.toHaveClass("-mx-2")
  })

  test("opening changes no class, only the attribute — the box cannot move", () => {
    const { rerender } = render(<InlineTrigger>Region</InlineTrigger>)
    const rest = screen.getByRole("button").className

    rerender(<InlineTrigger open>Region</InlineTrigger>)

    expect(screen.getByRole("button").className).toBe(rest)
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true")
  })

  // Hover is pure CSS (:hover, never JS), so the only way it could shift the
  // line is a variant class that touches geometry. None may: paint only.
  test("no state variant touches the box", () => {
    render(<InlineTrigger open>Region</InlineTrigger>)

    const tokens = [
      ...screen.getByRole("button").className.split(/\s+/),
      ...(screen
        .getByRole("button")
        .querySelector('[data-slot="inline-trigger-chevron"]')
        ?.getAttribute("class")
        ?.split(/\s+/) ?? []),
    ].filter((token) => token.includes(":"))

    expect(tokens).not.toHaveLength(0)
    for (const token of tokens) {
      const target = token.slice(token.lastIndexOf(":") + 1)
      expect(target).toMatch(/^(-?outline-offset|bg-|text-|(inset-)?ring|outline-|rotate-|scale-|transition|pointer-events)/)
    }
  })
})

describe("the chevron", () => {
  test("it is 12px, quiet at rest, and turns with the trigger", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    const chevronClass =
      screen.getByRole("button").querySelector('[data-slot="inline-trigger-chevron"]')?.getAttribute("class") ?? ""
    expect(chevronClass).toMatch(/(^|\s)size-3(\s|$)/)
    expect(chevronClass.split(/\s+/)).toEqual(
      expect.arrayContaining([
        "text-quiet",
        "group-hover:text-primary",
        "group-aria-expanded:rotate-90",
        "group-aria-expanded:text-primary",
      ]),
    )
  })

  test("it rotates on a 150ms transform transition that stills under reduced motion", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    const chevronClass =
      screen.getByRole("button").querySelector('[data-slot="inline-trigger-chevron"]')?.getAttribute("class") ?? ""
    expect(chevronClass.split(/\s+/)).toEqual(
      expect.arrayContaining(["transition-transform", "duration-150", "motion-reduce:transition-none"]),
    )
  })
})

describe("focus and overriding", () => {
  // :focus would put a ring on every mouse click.
  test("the ring is on focus-visible and never on focus", () => {
    render(<InlineTrigger>Region</InlineTrigger>)

    const className = screen.getByRole("button").className
    expect(className).toContain("focus-visible:outline-focus-ring")
    expect(className).not.toMatch(/(^|\s)focus:/)
  })

  test("className wins over what it sets", () => {
    render(<InlineTrigger className="rounded-none font-normal">Region</InlineTrigger>)

    const trigger = screen.getByRole("button")
    expect(trigger).toHaveClass("rounded-none", "font-normal")
    expect(trigger).not.toHaveClass("rounded-md")
    expect(trigger).not.toHaveClass("font-medium")
  })
})

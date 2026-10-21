import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import { useState } from "react"
import { describe, expect, test } from "vitest"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible"

function Setup(props: Parameters<typeof Collapsible>[0]) {
  return (
    <Collapsible {...props}>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsibleContent>
        <p>Section body</p>
      </CollapsibleContent>
    </Collapsible>
  )
}

describe("what a Collapsible is", () => {
  test("it starts closed and opens on press", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    expect(screen.queryByText("Section body")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.getByText("Section body")).toBeInTheDocument()
  })

  test("it closes on a second press", async () => {
    const user = userEvent.setup()
    render(<Setup defaultOpen />)

    expect(screen.getByText("Section body")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.queryByText("Section body")).not.toBeInTheDocument()
  })

  test("the trigger carries the wiring: aria-expanded and aria-controls onto the region", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    const trigger = screen.getByRole("button", { name: "Details" })
    expect(trigger).toHaveAttribute("type", "button")
    expect(trigger).toHaveAttribute("data-slot", "collapsible-trigger")
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger).not.toHaveAttribute("aria-controls")

    await user.click(trigger)

    const region = screen.getByText("Section body").closest('[data-slot="collapsible-content"]')
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(trigger.getAttribute("aria-controls")).toBe(region?.getAttribute("id"))
  })

  test("open and closed read as data-state on all three pieces", async () => {
    const user = userEvent.setup()
    const { container } = render(<Setup />)

    const root = container.querySelector('[data-slot="collapsible"]')
    const trigger = screen.getByRole("button", { name: "Details" })
    expect(root).toHaveAttribute("data-state", "closed")
    expect(trigger).toHaveAttribute("data-state", "closed")

    await user.click(trigger)

    expect(root).toHaveAttribute("data-state", "open")
    expect(trigger).toHaveAttribute("data-state", "open")
    expect(screen.getByText("Section body").closest('[data-slot="collapsible-content"]')).toHaveAttribute(
      "data-state",
      "open",
    )
  })

  test("the chevron rides along aria-hidden — aria-expanded already carries the state", () => {
    const { container } = render(<Setup />)

    const chevron = container.querySelector('[data-slot="collapsible-trigger-chevron"]')
    expect(chevron?.tagName).toBe("svg")
    expect(chevron).toHaveAttribute("aria-hidden", "true")
  })
})

describe("uncontrolled by default, controlled when asked", () => {
  test("defaultOpen starts it open and the trigger owns it after that", async () => {
    const user = userEvent.setup()
    render(<Setup defaultOpen />)

    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("aria-expanded", "true")

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.queryByText("Section body")).not.toBeInTheDocument()
  })

  test("open with onOpenChange holds it from outside", async () => {
    const user = userEvent.setup()
    const changes: boolean[] = []

    function Controlled() {
      const [open, setOpen] = useState(false)
      return (
        <Collapsible
          open={open}
          onOpenChange={(next) => {
            changes.push(next)
            setOpen(next)
          }}
        >
          <CollapsibleTrigger>Details</CollapsibleTrigger>
          <CollapsibleContent>
            <p>Section body</p>
          </CollapsibleContent>
        </Collapsible>
      )
    }
    render(<Controlled />)

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(changes).toEqual([true])
    expect(screen.getByText("Section body")).toBeInTheDocument()
  })

  test("a disabled section does not open", async () => {
    const user = userEvent.setup()
    render(<Setup disabled />)

    const trigger = screen.getByRole("button", { name: "Details" })
    expect(trigger).toBeDisabled()

    await user.click(trigger)

    expect(screen.queryByText("Section body")).not.toBeInTheDocument()
  })
})

describe("overriding it from outside", () => {
  test("className wins over what the trigger and the region set", async () => {
    const user = userEvent.setup()
    render(
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="text-primary">Details</CollapsibleTrigger>
        <CollapsibleContent className="ps-4">
          <p>Section body</p>
        </CollapsibleContent>
      </Collapsible>,
    )

    const trigger = screen.getByRole("button", { name: "Details" })
    expect(trigger).toHaveClass("text-primary")
    expect(trigger).not.toHaveClass("text-quiet")
    expect(screen.getByText("Section body").closest('[data-slot="collapsible-content"]')).toHaveClass("ps-4")

    await user.click(trigger)

    expect(trigger).toHaveClass("text-primary")
  })

  test("each piece carries a data-slot and passes the rest through", () => {
    const { container } = render(
      <Collapsible id="section" className="scroll-mt-4">
        <CollapsibleTrigger id="section-trigger">Details</CollapsibleTrigger>
        <CollapsibleContent id="section-body">
          <p>Section body</p>
        </CollapsibleContent>
      </Collapsible>,
    )

    expect(container.querySelector('[data-slot="collapsible"]')).toHaveAttribute("id", "section")
    expect(container.querySelector('[data-slot="collapsible"]')).toHaveClass("scroll-mt-4")
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("id", "section-trigger")
  })

  test("a caller cannot clobber the wiring with its own data-slot", () => {
    const { container } = render(
      <Collapsible defaultOpen data-slot="custom">
        <CollapsibleTrigger data-slot="custom-trigger">Details</CollapsibleTrigger>
        <CollapsibleContent data-slot="custom-content">
          <p>Section body</p>
        </CollapsibleContent>
      </Collapsible>,
    )

    expect(container.querySelector('[data-slot="custom"]')).toBeNull()
    expect(container.querySelector('[data-slot="collapsible"]')).not.toBeNull()
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute(
      "data-slot",
      "collapsible-trigger",
    )
    expect(
      screen.getByText("Section body").closest('[data-slot="collapsible-content"]'),
    ).not.toBeNull()
  })
})

describe("a screen reader gets a labelled region either way", () => {
  test("closed and open both pass axe", async () => {
    const user = userEvent.setup()
    const { container } = render(<Setup />)

    expect(await axe(container)).toHaveNoViolations()

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(await axe(container)).toHaveNoViolations()
  })
})

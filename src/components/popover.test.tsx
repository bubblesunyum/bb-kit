import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import { useState } from "react"
import { describe, expect, test } from "vitest"

import { Button } from "./button"
import { Popover, PopoverPanel, PopoverTrigger } from "./popover"

function Setup(props: Parameters<typeof Popover>[0]) {
  return (
    <Popover {...props}>
      <PopoverTrigger asChild>
        <Button>Details</Button>
      </PopoverTrigger>
      <PopoverPanel>
        <p>Panel body</p>
      </PopoverPanel>
    </Popover>
  )
}

describe("what a Popover is", () => {
  test("it starts closed and opens on press", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    expect(screen.queryByText("Panel body")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.getByText("Panel body")).toBeInTheDocument()
  })

  test("the trigger carries the wiring and a data-slot", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    const trigger = screen.getByRole("button", { name: "Details" })
    expect(trigger).toHaveAttribute("data-slot", "popover-trigger")
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog")
    expect(trigger).toHaveAttribute("aria-expanded", "false")

    await user.click(trigger)

    expect(trigger).toHaveAttribute("aria-expanded", "true")
  })

  test("the panel carries paint, layer, width clamp and a data-slot", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    await user.click(screen.getByRole("button", { name: "Details" }))

    const panel = screen.getByText("Panel body").closest('[data-slot="popover-panel"]')
    expect(panel).not.toBeNull()
    expect(panel).toHaveClass(
      "z-floating",
      "bg-card",
      "text-text",
      "border-border",
      "w-[min(var(--popover-width),calc(100vw-2rem))]",
    )
    expect(panel).toHaveStyle({ "--popover-width": "320px" })
  })

  test("a narrower width travels through the same clamp", async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button>Details</Button>
        </PopoverTrigger>
        <PopoverPanel width={200}>
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.getByText("Panel body").closest('[data-slot="popover-panel"]')).toHaveStyle({
      "--popover-width": "200px",
    })
  })
})

describe("closing it", () => {
  test("Escape closes it and focus returns to the trigger", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    const trigger = screen.getByRole("button", { name: "Details" })
    await user.click(trigger)
    expect(screen.getByText("Panel body")).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(screen.queryByText("Panel body")).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  test("an outside press closes it", async () => {
    const user = userEvent.setup()
    render(
      <>
        <button>Elsewhere</button>
        <Setup />
      </>,
    )

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByText("Panel body")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Elsewhere" }))
    expect(screen.queryByText("Panel body")).not.toBeInTheDocument()
  })

  test("closing still works when the trigger unmounted while open", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Setup />)

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByText("Panel body")).toBeInTheDocument()

    rerender(
      <Popover>
        <PopoverPanel>
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    await user.keyboard("{Escape}")
    expect(screen.queryByText("Panel body")).not.toBeInTheDocument()
  })
})

describe("portalling", () => {
  test("the panel lands on document.body, outside scrolling and filtered ancestors", async () => {
    const user = userEvent.setup()
    render(
      <div data-testid="scroller" className="overflow-auto backdrop-blur-md">
        <Setup />
      </div>,
    )

    await user.click(screen.getByRole("button", { name: "Details" }))

    const panel = screen
      .getByText("Panel body")
      .closest('[data-slot="popover-panel"]') as HTMLElement | null
    expect(panel).not.toBeNull()
    expect(screen.getByTestId("scroller")).not.toContainElement(panel)
    expect(document.body).toContainElement(panel)
  })
})

describe("controlled use", () => {
  test("open and onOpenChange own it together", async () => {
    const user = userEvent.setup()
    function ControlledSetup() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <span data-testid="state">{open ? "open" : "closed"}</span>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button>Details</Button>
            </PopoverTrigger>
            <PopoverPanel>
              <p>Panel body</p>
            </PopoverPanel>
          </Popover>
        </>
      )
    }
    render(<ControlledSetup />)

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByTestId("state")).toHaveTextContent("open")

    await user.keyboard("{Escape}")
    expect(screen.getByTestId("state")).toHaveTextContent("closed")
  })
})

describe("overriding it from outside", () => {
  test("className wins over what the parts set", async () => {
    const user = userEvent.setup()
    render(
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Details</Button>
        </PopoverTrigger>
        <PopoverPanel className="max-w-48 rounded-none">
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    const panel = screen.getByText("Panel body").closest('[data-slot="popover-panel"]')
    expect(panel).toHaveClass("max-w-48", "rounded-none")
    expect(panel).not.toHaveClass("rounded-lg")
  })

  test("the ring is on focus-visible and never on focus", () => {
    render(<Setup />)

    const className = screen.getByRole("button", { name: "Details" }).className
    expect(className).toContain("focus-visible:outline-focus-ring")
    expect(className).not.toMatch(/(^|\s)focus:/)
  })

  test("the open panel carries the kit ring, not the browser default outline", () => {
    render(
      <Popover defaultOpen>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverPanel>
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    // The panel takes focus on open and matches :focus-visible there; without
    // these classes the reader gets the browser-blue UA outline instead.
    const panel = screen.getByText("Panel body").closest('[data-slot="popover-panel"]')
    expect(panel?.className).toContain("focus-visible:outline-focus-ring")
    expect(panel?.className).not.toMatch(/(^|\s)focus:/)
  })

  // A caller passing its own data-slot must not win over the wiring.
  test("a caller cannot clobber the wiring with its own data-slot", () => {
    render(
      <Popover defaultOpen>
        <PopoverTrigger data-slot="custom-trigger">Details</PopoverTrigger>
        <PopoverPanel data-slot="custom-panel">
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute(
      "data-slot",
      "popover-trigger",
    )
    expect(
      screen.getByText("Panel body").closest('[data-slot="popover-panel"]'),
    ).not.toBeNull()
  })
})

describe("accessibility", () => {
  test("an open popover has no violations", async () => {
    const { container } = render(
      <main>
        <Popover defaultOpen>
          <PopoverTrigger asChild>
            <Button>Details</Button>
          </PopoverTrigger>
          <PopoverPanel aria-label="Details panel">
            <p>Panel body</p>
          </PopoverPanel>
        </Popover>
      </main>,
    )

    expect(screen.getByText("Panel body")).toBeInTheDocument()
    // The panel portals onto document.body, outside the container render
    // hands back — audit the whole body, which is also what the reader gets.
    const results = await axe(document.body)
    expect(results).toHaveNoViolations()
    expect(container).toBeDefined()
  })

  test("the open panel is a dialog, named by the caller", async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button>Details</Button>
        </PopoverTrigger>
        <PopoverPanel aria-label="Details panel">
          <p>Panel body</p>
        </PopoverPanel>
      </Popover>,
    )

    await user.click(screen.getByRole("button", { name: "Details" }))

    // Radix leaves the name to the caller: a panel without aria-label is an
    // unnamed dialog, so the name travels as an ordinary rest prop.
    expect(screen.getByRole("dialog", { name: "Details panel" })).toHaveAttribute(
      "data-slot",
      "popover-panel",
    )
  })
})

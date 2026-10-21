import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Button } from "./button"
import { PopoverPanel } from "./popover"
import { PopoverScrim } from "./popover-scrim"

const RECT = {
  x: 200,
  y: 100,
  width: 120,
  height: 40,
  top: 100,
  left: 200,
  right: 320,
  bottom: 140,
  toJSON: () => ({}),
} as DOMRect

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(RECT)
})

afterEach(() => {
  vi.restoreAllMocks()
})

function Setup(props: Partial<Parameters<typeof PopoverScrim>[0]>) {
  return (
    <PopoverScrim trigger={<Button>Details</Button>} {...props}>
      <PopoverPanel>
        <p>Panel body</p>
      </PopoverPanel>
    </PopoverScrim>
  )
}

function scrim() {
  return document.querySelector<HTMLElement>('[data-slot="popover-scrim"]')
}

function lift() {
  return document.querySelector<HTMLElement>('[data-slot="popover-scrim-lift"]')
}

function anchor() {
  return document.querySelector<HTMLElement>('[data-slot="popover-scrim-anchor"]')
}

describe("what a scrim popover is", () => {
  test("it starts closed: no scrim, no lift, one trigger", () => {
    render(<Setup />)

    expect(scrim()).not.toBeInTheDocument()
    expect(lift()).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Details" })).toBeInTheDocument()
    expect(anchor()).not.toHaveAttribute("inert")
  })

  test("it opens on press: scrim, lift and panel", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(screen.getByText("Panel body")).toBeInTheDocument()
    expect(scrim()).toBeInTheDocument()
    expect(lift()).toHaveTextContent("Details")
  })

  test("it opens from the keyboard and the lift is a real button", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    await user.tab()
    expect(screen.getByRole("button", { name: "Details" })).toHaveFocus()
    await user.keyboard("{Enter}")

    expect(screen.getByText("Panel body")).toBeInTheDocument()
    expect(lift()?.tagName).toBe("BUTTON")
    expect(lift()).not.toHaveAttribute("disabled")
    expect(lift()).not.toHaveAttribute("aria-hidden")
  })

  test("defaultOpen starts open", () => {
    render(<Setup defaultOpen />)

    expect(scrim()).toBeInTheDocument()
    expect(lift()).toBeInTheDocument()
  })
})

describe("the scrim", () => {
  test("it paints the scrim role at the scrim layer, never a copied rgba", () => {
    render(<Setup defaultOpen />)

    const layer = scrim()
    expect(layer).toHaveClass("bg-scrim", "z-scrim", "fixed", "inset-0")
    expect(layer).toHaveAttribute("aria-hidden", "true")
    expect(layer?.getAttribute("style")).toBeNull()
  })

  test("it portals onto document.body, outside clipping and filtered ancestors", async () => {
    const user = userEvent.setup()
    render(
      <div data-testid="scroller" className="overflow-auto backdrop-blur-md">
        <Setup />
      </div>,
    )

    await user.click(screen.getByRole("button", { name: "Details" }))

    expect(scrim()).toBeInTheDocument()
    expect(screen.getByTestId("scroller")).not.toContainElement(scrim())
    expect(document.body).toContainElement(scrim())
  })

  test("className reaches the scrim", () => {
    render(<Setup defaultOpen className="backdrop-blur-sm" />)

    expect(scrim()).toHaveClass("bg-scrim", "backdrop-blur-sm")
  })
})

describe("the lifted trigger", () => {
  test("it sits exactly over the measured box at the trigger layer", () => {
    render(<Setup defaultOpen />)

    expect(lift()).toHaveClass("z-trigger")
    expect(lift()).toHaveStyle({
      position: "fixed",
      top: "100px",
      left: "200px",
      width: "120px",
      height: "40px",
    })
  })

  test("it ignores the anchor's own zero rect — display:contents reports none in Chromium", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.slot === "popover-scrim-anchor" ? ({ ...RECT, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 } as DOMRect) : RECT
    })
    render(<Setup defaultOpen />)

    expect(lift()).toHaveStyle({
      position: "fixed",
      top: "100px",
      left: "200px",
      width: "120px",
      height: "40px",
    })
  })

  test("it re-measures on scroll, so it tracks its original", () => {
    render(<Setup defaultOpen />)
    expect(lift()).toHaveStyle({ top: "100px", left: "200px" })

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      ...RECT,
      top: 300,
      left: 50,
    } as DOMRect)
    fireEvent.scroll(window)

    expect(lift()).toHaveStyle({ top: "300px", left: "50px" })
  })

  test("it reports open and the wiring wins over the caller", () => {
    render(
      <Setup
        defaultOpen
        trigger={
          <Button data-slot="hijack" aria-expanded={false}>
            Details
          </Button>
        }
      />,
    )

    expect(lift()).toHaveAttribute("data-slot", "popover-scrim-lift")
    expect(lift()).toHaveAttribute("aria-expanded", "true")
    expect(lift()).toHaveAttribute("data-state", "open")
  })

  test("pressing it fires the caller's handler, then closes", async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Setup defaultOpen trigger={<Button onClick={onClick}>Details</Button>} />)

    await user.click(lift()!)

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(scrim()).not.toBeInTheDocument()
    expect(lift()).not.toBeInTheDocument()
  })

  test("a prevented click still closes — dismissal is the outside press, not the handler", async () => {
    const user = userEvent.setup()
    render(
      <Setup
        defaultOpen
        trigger={
          <Button
            onClick={(event) => {
              event.preventDefault()
            }}
          >
            Details
          </Button>
        }
      />,
    )

    await user.click(lift()!)

    expect(scrim()).not.toBeInTheDocument()
    expect(lift()).not.toBeInTheDocument()
  })

  test("it copies the trigger's paint, and the caller's classes win", () => {
    render(<Setup defaultOpen trigger={<Button className="rounded-none">Details</Button>} />)

    expect(lift()).toHaveClass("rounded-none")
    expect(lift()).not.toHaveClass("rounded-lg")
  })

  test("its ring is on focus-visible and never on focus", () => {
    render(<Setup defaultOpen />)

    const className = lift()?.className ?? ""
    expect(className).toContain("focus-visible:outline-focus-ring")
    expect(className).not.toMatch(/(^|\s)focus:/)
  })
})

describe("the in-place trigger while open", () => {
  test("it goes inert, leaving the lift as the one tab stop", () => {
    render(<Setup defaultOpen />)

    expect(anchor()).toHaveAttribute("inert")
  })

  test("it stops being inert on close", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(anchor()).toHaveAttribute("inert")

    await user.keyboard("{Escape}")
    expect(anchor()).not.toHaveAttribute("inert")
  })
})

describe("closing it", () => {
  test("Escape closes it and focus returns to the in-place trigger", async () => {
    const user = userEvent.setup()
    render(<Setup />)

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByText("Panel body")).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(scrim()).not.toBeInTheDocument()
    expect(lift()).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Details" })).toHaveFocus()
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
    expect(scrim()).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Elsewhere" }))
    expect(scrim()).not.toBeInTheDocument()
    expect(lift()).not.toBeInTheDocument()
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
          <PopoverScrim open={open} onOpenChange={setOpen} trigger={<Button>Details</Button>}>
            <PopoverPanel>
              <p>Panel body</p>
            </PopoverPanel>
          </PopoverScrim>
        </>
      )
    }
    render(<ControlledSetup />)

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByTestId("state")).toHaveTextContent("open")
    expect(scrim()).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(screen.getByTestId("state")).toHaveTextContent("closed")
    expect(scrim()).not.toBeInTheDocument()
  })
})

describe("accessibility", () => {
  test("an open scrim popover has no violations", async () => {
    const { container } = render(
      <main>
        {/* Radix leaves the name to the caller: without it this is an
            unnamed dialog, the same as a bare PopoverPanel. */}
        <PopoverScrim defaultOpen trigger={<Button>Details</Button>}>
          <PopoverPanel aria-label="Details panel">
            <p>Panel body</p>
          </PopoverPanel>
        </PopoverScrim>
      </main>,
    )

    expect(screen.getByText("Panel body")).toBeInTheDocument()
    // The scrim, lift and panel all portal onto document.body, outside the
    // container render hands back — audit the whole body instead.
    const results = await axe(document.body)
    expect(results).toHaveNoViolations()
    expect(container).toBeDefined()
  })
})

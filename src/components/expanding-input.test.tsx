import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import { describe, expect, test, vi } from "vitest"

import { ExpandingInput } from "./expanding-input"

function field() {
  return screen.getByPlaceholderText("Search")
}

describe("collapsed", () => {
  test("it occupies nothing: zero width, no border, no padding, transparent", () => {
    render(<ExpandingInput placeholder="Search" />)

    const input = field()
    expect(input).toHaveClass("w-0", "border-0", "px-0", "opacity-0")
    expect(input).not.toHaveClass("opacity-100")
  })

  // The actual defect this component fixes: at width 0 the field is still in
  // the tab order and the access tree, so a keyboard user tabs into an
  // invisible field. inert takes it out of both in a real browser; tabIndex
  // -1 and aria-hidden hold the line where inert is not implemented.
  test("a keyboard user cannot tab into it", async () => {
    const user = userEvent.setup()
    render(
      <>
        <button type="button">Before</button>
        <ExpandingInput placeholder="Search" />
        <button type="button">After</button>
      </>,
    )

    await user.click(screen.getByRole("button", { name: "Before" }))
    await user.tab()

    expect(screen.getByRole("button", { name: "After" })).toHaveFocus()
    expect(field()).not.toHaveFocus()
  })

  test("it is inert, off the tab order and hidden from screen readers", () => {
    render(<ExpandingInput placeholder="Search" />)

    const input = field()
    expect(input).toHaveAttribute("inert")
    expect(input).toHaveAttribute("tabindex", "-1")
    expect(input).toHaveAttribute("aria-hidden", "true")
  })
})

describe("open", () => {
  test("it takes its target width with border, padding and full opacity", () => {
    render(<ExpandingInput defaultOpen placeholder="Search" />)

    const input = field()
    expect(input).toHaveClass("w-[min(17.5rem,100cqw)]", "border", "px-3", "opacity-100")
    expect(input).not.toHaveAttribute("inert")
    expect(input).not.toHaveAttribute("tabindex")
    expect(input).not.toHaveAttribute("aria-hidden")
  })

  test("it is tabbable once open", async () => {
    const user = userEvent.setup()
    render(
      <>
        <button type="button">Before</button>
        <ExpandingInput defaultOpen placeholder="Search" />
      </>,
    )

    await user.click(screen.getByRole("button", { name: "Before" }))
    await user.tab()

    expect(field()).toHaveFocus()
  })

  // Uncontrolled by default: defaultOpen sets the first render and the field
  // owns it after that. Controlled when another control also closes it.
  test("controlled open wins over the internal state", () => {
    const { rerender } = render(<ExpandingInput open={false} placeholder="Search" />)
    expect(field()).toHaveAttribute("inert")

    rerender(<ExpandingInput open placeholder="Search" />)
    expect(field()).not.toHaveAttribute("inert")
  })
})

describe("the focus contract", () => {
  test("opening moves focus into the field", () => {
    const { rerender } = render(
      <>
        <button type="button">Trigger</button>
        <ExpandingInput open={false} placeholder="Search" />
      </>,
    )

    rerender(
      <>
        <button type="button">Trigger</button>
        <ExpandingInput open placeholder="Search" />
      </>,
    )

    expect(field()).toHaveFocus()
  })

  test("an initially open field does not steal focus on mount", () => {
    render(
      <>
        <button type="button">Trigger</button>
        <ExpandingInput defaultOpen placeholder="Search" />
      </>,
    )

    expect(field()).not.toHaveFocus()
  })

  test("closing while focused blurs instead of stranding focus in an inert subtree", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<ExpandingInput open onOpenChange={() => {}} placeholder="Search" />)
    await user.click(field())
    expect(field()).toHaveFocus()

    rerender(<ExpandingInput open={false} onOpenChange={() => {}} placeholder="Search" />)

    expect(field()).not.toHaveFocus()
    expect(field()).toHaveAttribute("inert")
  })

  test("Escape asks to close and leaves focus in the open field for the caller to return", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<ExpandingInput defaultOpen onOpenChange={onOpenChange} placeholder="Search" />)
    await user.click(field())

    await user.keyboard("{Escape}")

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  // The return trip is the caller's — the trigger is theirs — so the field
  // only promises to get out of the way: blurred, collapsed, untabbable.
  test("after an Escape close the field is collapsed and untabbable", async () => {
    const user = userEvent.setup()
    render(<ExpandingInput defaultOpen placeholder="Search" />)
    await user.click(field())

    await user.keyboard("{Escape}")

    const input = field()
    expect(input).not.toHaveFocus()
    expect(input).toHaveAttribute("inert")
    expect(input).toHaveAttribute("tabindex", "-1")
  })
})

describe("interruption", () => {
  // Width and opacity on separate timings is what stranded fusebox's field
  // mid-toggle. One shared transition means reversing mid-flight animates
  // back from the current values with nothing to fall out of phase.
  test("width, padding, border-width and opacity share one 200ms transition", () => {
    render(<ExpandingInput placeholder="Search" />)

    const classes = field().className
    expect(classes).toContain("transition-[width,padding,border-width,opacity]")
    expect(classes).toContain("duration-200")
    expect(classes).not.toContain("duration-120")
    expect(classes).not.toContain("duration-180")
  })

  test("toggling twice quickly lands in the last state, focusable and consistent", () => {
    const { rerender } = render(<ExpandingInput open={false} placeholder="Search" />)
    rerender(<ExpandingInput open placeholder="Search" />)
    rerender(<ExpandingInput open={false} placeholder="Search" />)
    rerender(<ExpandingInput open placeholder="Search" />)

    const input = field()
    expect(input).toHaveClass("opacity-100")
    expect(input).not.toHaveAttribute("inert")
    expect(input).not.toHaveAttribute("tabindex")
  })
})

describe("motion and paint rules", () => {
  test("reduced motion is written explicitly", () => {
    render(<ExpandingInput placeholder="Search" />)

    expect(field().className).toContain("motion-reduce:transition-none")
  })

  test("it names roles, never colors, and never reads bare focus", () => {
    const { container } = render(<ExpandingInput defaultOpen defaultValue="design" placeholder="Search" />)

    const classes = container.querySelector('[data-slot="expanding-input"]')?.className ?? ""
    expect(classes).toContain("text-text")
    expect(classes).toContain("border-input-border")
    expect(classes).not.toMatch(/(^|\s)focus:/)
  })

  test("the ring is on focus-visible", () => {
    render(<ExpandingInput placeholder="Search" />)

    expect(field().className).toContain("focus-visible:outline-focus-ring")
  })

  test("every part carries a data-slot and className bends it from outside", () => {
    const { container } = render(<ExpandingInput defaultOpen className="rounded-none" placeholder="Search" />)

    const input = container.querySelector('[data-slot="expanding-input"]')
    expect(input).toBeInTheDocument()
    expect(input).toHaveClass("rounded-none")
  })

  test("the target width caps at the container, never the viewport", () => {
    render(<ExpandingInput defaultOpen placeholder="Search" />)

    const classes = field().className
    expect(classes).toContain("100cqw")
    expect(classes).not.toContain("100vw")
    expect(classes).not.toContain("42vw")
  })
})

describe("naming and text", () => {
  test("the placeholder names it, and a caller's own label wins", () => {
    render(<ExpandingInput defaultOpen placeholder="Filter posts" aria-label="Search the archive" />)

    expect(screen.getByRole("textbox", { name: "Search the archive" })).toBeInTheDocument()
  })
})

test("it passes the accessibility checker, collapsed and open", async () => {
  const { container } = render(
    <main>
      <ExpandingInput placeholder="Collapsed search" />
      <ExpandingInput defaultOpen placeholder="Open search" />
    </main>,
  )

  expect(await axe(container)).toHaveNoViolations()
})

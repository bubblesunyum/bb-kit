import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, test, vi } from "vitest"

import { SegmentedControl, ToolbarSegmentedControl } from "./segmented-control"

const OPTIONS = [
  { value: "day", label: "Day", count: 12 },
  { value: "week", label: "Week", count: 84 },
  { value: "month", label: "Month", count: 365 },
] as const

describe("what a SegmentedControl is", () => {
  test("it is a radiogroup whose options are radios", () => {
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    expect(screen.getByRole("radiogroup", { name: "Range" })).toBeInTheDocument()
    expect(screen.getAllByRole("radio")).toHaveLength(3)
    expect(screen.getByRole("radio", { name: "Day 12" })).toBeInTheDocument()
  })

  test("the matching option is checked and the rest are not", () => {
    render(<SegmentedControl aria-label="Range" value="week" options={OPTIONS} />)

    expect(screen.getByRole("radio", { name: "Day 12" })).toHaveAttribute(
      "aria-checked",
      "false",
    )
    expect(screen.getByRole("radio", { name: "Week 84" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
  })

  test("it carries data-slots and passes the rest through", () => {
    render(
      <SegmentedControl aria-label="Range" id="range" value="day" options={OPTIONS} />,
    )

    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "data-slot",
      "segmented-control",
    )
    expect(screen.getByRole("radiogroup")).toHaveAttribute("id", "range")
    expect(screen.getAllByRole("radio")[0]).toHaveAttribute(
      "data-slot",
      "segmented-control-item",
    )
    expect(screen.getByText("12")).toHaveAttribute("data-slot", "segmented-control-count")
  })

  test("options without a count render no count", () => {
    render(
      <SegmentedControl
        aria-label="Range"
        value="day"
        options={[{ value: "day", label: "Day" }]}
      />,
    )

    expect(
      screen.getByRole("radio").querySelector('[data-slot="segmented-control-count"]'),
    ).toBeNull()
  })
})

describe("selecting an option", () => {
  test("a click asks for that option's value", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <SegmentedControl
        aria-label="Range"
        value="day"
        onValueChange={onValueChange}
        options={OPTIONS}
      />,
    )

    await user.click(screen.getByRole("radio", { name: "Week 84" }))

    expect(onValueChange).toHaveBeenCalledWith("week")
  })

  test("a click with no handler does nothing", async () => {
    const user = userEvent.setup()
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    await user.click(screen.getByRole("radio", { name: "Week 84" }))

    expect(screen.getByRole("radio", { name: "Day 12" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
  })

  test("arrows move and select", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    screen.getByRole("radio", { name: "Day 12" }).focus()
    /* Held until the roving timeout lands: Radix only turns an arrow-key
       focus into a selection while the key is down, and a real press holds it
       for tens of milliseconds. One synchronous down+up releases first, so a
       single keystroke selects nothing anywhere, browser or jsdom. */
    await user.keyboard("{ArrowRight>}")
    await waitFor(() => {
      expect(screen.getByRole("radio", { name: "Week 84" })).toHaveAttribute(
        "aria-checked",
        "true",
      )
    })
    await user.keyboard("{/ArrowRight}")

    expect(screen.getByRole("radio", { name: "Day 12" })).toHaveAttribute(
      "aria-checked",
      "false",
    )
    expect(screen.getByRole("radio", { name: "Week 84" })).toHaveFocus()
  })

  test("the group is one tab stop", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    // In through the front: the checked option takes focus.
    await user.tab()
    expect(screen.getByRole("radio", { name: "Day 12" })).toHaveFocus()
    // Out the back: nothing else in the group takes a stop.
    await user.tab()
    expect(screen.getByRole("radiogroup").contains(document.activeElement)).toBe(false)
    // And back in: focus returns to whatever is checked now, not the first.
    await user.tab()
    expect(screen.getByRole("radio", { name: "Day 12" })).toHaveFocus()
  })

  test("the tab stop roves with the selection", async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole("radio", { name: "Week 84" }))
    await user.tab()
    expect(screen.getByRole("radiogroup").contains(document.activeElement)).toBe(false)

    await user.keyboard("{Shift>}{Tab}{/Shift}")
    expect(screen.getByRole("radio", { name: "Week 84" })).toHaveFocus()
  })
})

describe("selected and unselected", () => {
  test("they differ by weight and fill as well as by shadow", () => {
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    const selected = screen.getByRole("radio", { name: "Day 12" })
    const unselected = screen.getByRole("radio", { name: "Week 84" })
    expect(selected).toHaveClass("bg-card", "font-medium", "text-text", "shadow-xs")
    expect(unselected).toHaveClass("font-normal", "text-quiet")
    expect(unselected).not.toHaveClass("bg-card", "font-medium", "shadow-xs")
  })

  test("a quiet count sits beside each label", () => {
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    const count = screen.getByText("84")
    expect(count).toHaveClass("font-mono", "text-xs", "tabular-nums", "text-quiet")
  })

  test("the selected count takes the label's colour, not quiet", () => {
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    expect(screen.getByText("12")).not.toHaveClass("text-quiet")
  })
})

describe("the two forms", () => {
  test("the toolbar selection inverts to ink on page", () => {
    render(
      <ToolbarSegmentedControl aria-label="Range" value="week" options={OPTIONS} />,
    )

    const selected = screen.getByRole("radio", { name: "Week 84" })
    expect(selected).toHaveClass("bg-text", "font-medium", "text-page", "shadow-xs")
    expect(selected).not.toHaveClass("bg-card", "text-text")
  })

  test("the wrapper renders exactly what the variant does", () => {
    const { container: wrapped } = render(
      <ToolbarSegmentedControl aria-label="Range" value="day" options={OPTIONS} />,
    )
    const { container: direct } = render(
      <SegmentedControl
        aria-label="Range"
        variant="toolbar"
        value="day"
        options={OPTIONS}
      />,
    )

    expect(wrapped.innerHTML).toBe(direct.innerHTML)
  })
})

describe("focus and overriding", () => {
  // :focus would put a ring on every mouse click.
  test("the ring is on focus-visible and never on focus", () => {
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} />)

    const className = screen.getByRole("radio", { name: "Day 12" }).className
    expect(className).toContain("focus-visible:outline-focus-ring")
    expect(className).not.toMatch(/(^|\s)focus:/)
  })

  test("className wins over what it sets", () => {
    render(
      <SegmentedControl
        aria-label="Range"
        value="day"
        options={OPTIONS}
        className="rounded-none"
      />,
    )

    const group = screen.getByRole("radiogroup")
    expect(group).toHaveClass("rounded-none")
    expect(group).not.toHaveClass("rounded-md")
  })
})

describe("a wrong guess at a variant", () => {
  test("it says so in the console rather than silently doing nothing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

    // @ts-expect-error the point of the test is the value the types forbid.
    render(<SegmentedControl aria-label="Range" value="day" options={OPTIONS} variant="xl" />)

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('unknown SegmentedControl\'s variant "xl"'),
    )
    warn.mockRestore()
  })
})

/* The caller owns the selection; the control only asks for the opposite. */
function Harness() {
  const [value, setValue] = useState("day")

  return (
    <SegmentedControl
      aria-label="Range"
      value={value}
      onValueChange={setValue}
      options={OPTIONS}
    />
  )
}

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, test } from "vitest"

import { Button } from "./button"
import { Popover, PopoverPanel, PopoverTrigger } from "./popover"
import { Toolbar, ToolbarCluster } from "./toolbar"

describe("what a Toolbar is", () => {
  test("it is a toolbar landmark that sticks and lets content scroll under it", () => {
    render(<Toolbar aria-label="Page">Title</Toolbar>)

    const bar = screen.getByRole("toolbar", { name: "Page" })
    expect(bar).toHaveAttribute("data-slot", "toolbar")
    expect(bar).toHaveClass("sticky", "top-0", "z-sticky", "flex-wrap")
  })

  test("it is translucent page fill with a blur, in roles only", () => {
    render(<Toolbar aria-label="Page">Title</Toolbar>)

    const bar = screen.getByRole("toolbar")
    expect(bar).toHaveClass("bg-page/92", "backdrop-blur-[10px]", "border-b", "border-border")
  })

  test("it passes the rest through", () => {
    render(
      <Toolbar aria-label="Page" id="page-bar" orientation="vertical">
        Title
      </Toolbar>,
    )

    const bar = screen.getByRole("toolbar")
    expect(bar).toHaveAttribute("id", "page-bar")
    expect(bar).toHaveAttribute("aria-orientation", "vertical")
  })
})

describe("the cluster", () => {
  test("it cannot shrink below its content, so the bar wraps it whole", () => {
    render(
      <Toolbar aria-label="Page">
        <ToolbarCluster>
          <Button>Run</Button>
        </ToolbarCluster>
      </Toolbar>,
    )

    const cluster = screen.getByRole("button", { name: "Run" }).parentElement
    expect(cluster).toHaveAttribute("data-slot", "toolbar-cluster")
    expect(cluster).toHaveClass("ml-auto", "shrink-0", "max-w-full", "flex-wrap")
  })
})

describe("the backdrop-filter gotcha", () => {
  test("a Popover anchored inside portals onto document.body, unclipped", async () => {
    const user = userEvent.setup()
    render(
      <Toolbar aria-label="Page">
        <ToolbarCluster>
          <Popover>
            <PopoverTrigger asChild>
              <Button>Columns</Button>
            </PopoverTrigger>
            <PopoverPanel>
              <p>Panel body</p>
            </PopoverPanel>
          </Popover>
        </ToolbarCluster>
      </Toolbar>,
    )

    // The blur on the bar is the trap: it contains position:fixed descendants.
    expect(screen.getByRole("toolbar")).toHaveClass("backdrop-blur-[10px]")

    await user.click(screen.getByRole("button", { name: "Columns" }))

    const panel = screen
      .getByText("Panel body")
      .closest('[data-slot="popover-panel"]') as HTMLElement | null
    expect(panel).not.toBeNull()
    expect(screen.getByRole("toolbar")).not.toContainElement(panel)
    expect(document.body).toContainElement(panel)
  })
})

describe("overriding it from outside", () => {
  test("className wins over what it sets", () => {
    render(
      <Toolbar aria-label="Page" className="static border-transparent bg-card">
        Title
      </Toolbar>,
    )

    const bar = screen.getByRole("toolbar")
    expect(bar).toHaveClass("static", "bg-card", "border-transparent")
    expect(bar).not.toHaveClass("sticky", "bg-page/92", "border-border")
  })

  test("the cluster bends too", () => {
    render(
      <Toolbar aria-label="Page">
        <ToolbarCluster className="gap-0">
          <Button>Run</Button>
        </ToolbarCluster>
      </Toolbar>,
    )

    const cluster = screen.getByRole("button", { name: "Run" }).parentElement
    expect(cluster).toHaveClass("gap-0")
    expect(cluster).not.toHaveClass("gap-2")
  })
})

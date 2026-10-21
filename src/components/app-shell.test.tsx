import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { AppShell, AppShellMain, AppShellSidebar } from "./app-shell"

describe("the grid", () => {
  test("two tracks: the sidebar takes what it needs, the main takes the rest", () => {
    render(
      <AppShell data-testid="shell">
        <AppShellSidebar>nav</AppShellSidebar>
        <AppShellMain>content</AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell")).toHaveClass(
      "relative",
      "grid",
      "items-start",
      "gap-6",
      "grid-cols-[auto_minmax(0,1fr)]",
    )
  })

  // Fusebox puts the floor on .rightcol and .side, never on .app — the second
  // track's minmax does that job. A min-w-0 here would be a rule copied from
  // nowhere.
  test("the floor is on the column contents, not on the grid", () => {
    render(
      <AppShell data-testid="shell">
        <AppShellSidebar data-testid="side">nav</AppShellSidebar>
        <AppShellMain data-testid="main">content</AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell").className).not.toMatch(/min-w-0/)
    expect(screen.getByTestId("side")).toHaveClass("min-w-0")
    expect(screen.getByTestId("main")).toHaveClass("min-w-0")
  })

  test("children render as given, in order", () => {
    render(
      <AppShell data-testid="shell">
        <AppShellSidebar data-testid="side">nav</AppShellSidebar>
        <AppShellMain data-testid="main">content</AppShellMain>
      </AppShell>,
    )

    const shell = screen.getByTestId("shell")
    expect(shell).toHaveAttribute("data-slot", "app-shell")
    expect(screen.getByTestId("side")).toHaveAttribute("data-slot", "app-shell-sidebar")
    expect(screen.getByTestId("main")).toHaveAttribute("data-slot", "app-shell-main")
    expect([...shell.children].map((child) => child.getAttribute("data-testid"))).toEqual([
      "side",
      "main",
    ])
  })
})

describe("the sidebar", () => {
  test("it sticks at full viewport height and scrolls on its own", () => {
    render(<AppShellSidebar data-testid="side">nav</AppShellSidebar>)

    expect(screen.getByTestId("side")).toHaveClass(
      "sticky",
      "top-0",
      "h-[100vh]",
      "supports-[height:100dvh]:h-[100dvh]",
      "overflow-y-auto",
      "overscroll-contain",
      "flex",
      "flex-col",
    )
  })

  // From fusebox's `.side > *`: children hold their size rather than
  // shrinking into a viewport-tall scroller.
  test("its children cannot shrink", () => {
    render(<AppShellSidebar data-testid="side">nav</AppShellSidebar>)

    expect(screen.getByTestId("side")).toHaveClass("[&>*]:flex-none")
  })
})

describe("the two collapses", () => {
  // Fusebox's 860px breakpoint, as a container query: the shell's own width,
  // never a JS read of the screen — paired with a viewport fallback carrying
  // the same declarations, because the container query only matches inside a
  // container-type ancestor and a default full-page shell has none.
  test("under 860px of shell width the grid goes single column and the sidebar scrolls with the page", () => {
    render(
      <AppShell data-testid="shell">
        <AppShellSidebar data-testid="side">nav</AppShellSidebar>
        <AppShellMain>content</AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell")).toHaveClass("@max-[860px]:grid-cols-[minmax(0,1fr)]")
    expect(screen.getByTestId("shell")).toHaveClass("max-[860px]:grid-cols-[minmax(0,1fr)]")
    expect(screen.getByTestId("side")).toHaveClass(
      "@max-[860px]:static",
      "@max-[860px]:h-auto",
      "@max-[860px]:overflow-visible",
    )
    expect(screen.getByTestId("side")).toHaveClass(
      "max-[860px]:static",
      "max-[860px]:h-auto",
      "max-[860px]:overflow-visible",
    )
  })

  // Fusebox's explore mode: the sidebar hidden means one column, reached here
  // by leaving the piece out rather than by a flag switching it off.
  test("with no sidebar rendered the grid is one column at every width", () => {
    render(
      <AppShell data-testid="shell">
        <AppShellMain>content</AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell")).toHaveClass(
      "not-has-[>[data-slot=app-shell-sidebar]]:grid-cols-[minmax(0,1fr)]",
    )
  })
})

describe("overriding it from outside", () => {
  test("className wins over what each part sets", () => {
    render(
      <AppShell data-testid="shell" className="gap-2">
        <AppShellSidebar data-testid="side" className="static">
          nav
        </AppShellSidebar>
        <AppShellMain data-testid="main" className="min-w-full">
          content
        </AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell")).toHaveClass("gap-2")
    expect(screen.getByTestId("shell")).not.toHaveClass("gap-6")
    expect(screen.getByTestId("side")).toHaveClass("static")
    expect(screen.getByTestId("side")).not.toHaveClass("sticky")
    expect(screen.getByTestId("main")).toHaveClass("min-w-full")
    expect(screen.getByTestId("main")).not.toHaveClass("min-w-0")
  })

  test("every part carries a data-slot and passes the rest through", () => {
    render(
      <AppShell id="shell" data-testid="shell">
        <AppShellSidebar id="side" data-testid="side">
          nav
        </AppShellSidebar>
        <AppShellMain id="main" data-testid="main">
          content
        </AppShellMain>
      </AppShell>,
    )

    expect(screen.getByTestId("shell")).toHaveAttribute("data-slot", "app-shell")
    expect(screen.getByTestId("shell")).toHaveAttribute("id", "shell")
    expect(screen.getByTestId("side")).toHaveAttribute("data-slot", "app-shell-sidebar")
    expect(screen.getByTestId("side")).toHaveAttribute("id", "side")
    expect(screen.getByTestId("main")).toHaveAttribute("data-slot", "app-shell-main")
    expect(screen.getByTestId("main")).toHaveAttribute("id", "main")
  })
})

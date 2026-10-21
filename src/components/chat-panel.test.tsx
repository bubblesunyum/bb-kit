import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

import type { AnchoredPositionOptions } from "@/hooks/use-anchored-position"
import { ChatComposer } from "./chat-composer"
import { ChatPanel } from "./chat-panel"
import { ChatThread } from "./chat-thread"

/* `hide` only fires on real layout, which jsdom never does — so the two
   hide tests below steer the hook's `middlewareData` past the real
   positioning and assert the panel follows it. Every other test leaves the
   control unset and gets the real hook. */
const hideControl = vi.hoisted(() => ({ referenceHidden: undefined as boolean | undefined }))

vi.mock("@/hooks/use-anchored-position", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-anchored-position")>()
  return {
    ...actual,
    useAnchoredPosition: (options?: AnchoredPositionOptions) => {
      const positioned = actual.useAnchoredPosition(options)
      if (hideControl.referenceHidden === undefined) return positioned
      return {
        ...positioned,
        isPositioned: true,
        middlewareData: {
          ...positioned.middlewareData,
          hide: { referenceHidden: hideControl.referenceHidden },
        },
      }
    },
  }
})

afterEach(() => {
  hideControl.referenceHidden = undefined
})

describe("what a ChatPanel is", () => {
  test("it portals onto the body, out of clipping ancestors", () => {
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    const panel = screen.getByTestId("panel")
    expect(panel.parentElement).toBe(document.body)

    anchor.remove()
  })

  test("it carries the floating paint and a data-slot", () => {
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    const panel = screen.getByTestId("panel")
    expect(panel).toHaveAttribute("data-slot", "chat-panel")
    expect(panel).toHaveClass(
      "z-floating",
      "rounded-lg",
      "border",
      "border-border",
      "bg-card",
      "text-text",
      "shadow-md",
    )

    anchor.remove()
  })

  test("it is positioned by the anchor, and stays hidden until the position lands", () => {
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    // jsdom never lays out, so floating-ui never reports a position: the
    // panel holds still and hidden rather than flashing at the origin.
    expect(screen.getByTestId("panel")).toHaveStyle({ position: "absolute", visibility: "hidden" })

    anchor.remove()
  })

  test("it hides while the anchor is scrolled out of sight", () => {
    hideControl.referenceHidden = true
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    // Positioned, but the anchor is gone from view — so hidden, the way the
    // panel holds before the first position lands.
    expect(screen.getByTestId("panel")).toHaveStyle({ visibility: "hidden" })

    anchor.remove()
  })

  test("it returns when the anchor scrolls back into sight", () => {
    hideControl.referenceHidden = false
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    const panel = screen.getByTestId("panel")
    expect(panel.style.visibility).toBe("")

    anchor.remove()
  })

  test("thread and composer compose inside it at the call site", () => {
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor}>
        <ChatThread messages={[{ id: "q1", role: "question", text: "Which fields are empty?" }]} />
        <ChatComposer value="" />
      </ChatPanel>,
    )

    expect(screen.getByText("Which fields are empty?")).toBeInTheDocument()
    // Role queries skip the panel until it is positioned — jsdom never lays
    // out, so the guard holds and the textbox leaves the accessibility tree.
    // In a browser the position lands and the roles resolve.
    const panel = document.body.querySelector('[data-slot="chat-panel"]')
    expect(panel?.querySelector('[data-slot="chat-composer-input"]')).toHaveAttribute(
      "aria-label",
      "Ask anything",
    )

    anchor.remove()
  })

  test("className bends it from outside", () => {
    const anchor = document.createElement("button")
    document.body.appendChild(anchor)

    render(
      <ChatPanel anchor={anchor} data-testid="panel" className="w-80">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    expect(screen.getByTestId("panel")).toHaveClass("w-80")

    anchor.remove()
  })

  test("without an anchor it still renders, waiting for one", () => {
    render(
      <ChatPanel anchor={null} data-testid="panel">
        <ChatThread messages={[]} />
      </ChatPanel>,
    )

    expect(screen.getByTestId("panel")).toBeInTheDocument()
  })
})

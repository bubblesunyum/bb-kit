import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import type { FormEvent } from "react"
import { describe, expect, test, vi } from "vitest"

import { AWKWARD } from "@/test/awkward-content"
import { ChatComposer } from "./chat-composer"

describe("what a ChatComposer is", () => {
  test("it is a real form with a labelled field", () => {
    render(<ChatComposer value="" />)

    expect(screen.getByRole("textbox", { name: "Ask anything" })).toHaveAttribute("type", "text")
  })

  test("the send is a submit button, not a new primitive", () => {
    render(<ChatComposer value="hi" />)

    const send = screen.getByRole("button", { name: "Send" })
    expect(send).toHaveAttribute("type", "submit")
    expect(send).toHaveAttribute("data-slot", "chat-composer-send")
  })

  test("every part carries a data-slot", () => {
    const { container } = render(<ChatComposer value="hi" />)

    for (const slot of ["chat-composer", "chat-composer-input", "chat-composer-send"]) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument()
    }
  })

  test("className sizes the form's box", () => {
    render(<ChatComposer value="" className="w-80" />)

    expect(screen.getByRole("textbox").closest('[data-slot="chat-composer"]')).toHaveClass("w-80")
  })
})

describe("the send stays disabled until there is something to send", () => {
  test("empty means disabled", () => {
    render(<ChatComposer value="" />)

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
  })

  test("whitespace alone is still empty", () => {
    render(<ChatComposer value="   " />)

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
  })

  test("a question enables it", () => {
    render(<ChatComposer value="Which fields are empty?" />)

    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled()
  })

  test("typing asks for the new value", async () => {
    const onValueChange = vi.fn()
    render(<ChatComposer value="" onValueChange={onValueChange} />)

    await userEvent.type(screen.getByRole("textbox"), "d")

    expect(onValueChange).toHaveBeenCalledWith("d")
  })

  test("typing with no handler does not crash", async () => {
    render(<ChatComposer value="" />)

    await userEvent.type(screen.getByRole("textbox"), "d")

    expect(screen.getByRole("textbox")).toHaveValue("")
  })
})

describe("submitting", () => {
  test("pressing send asks the question, trimmed", async () => {
    const onSubmit = vi.fn()
    render(<ChatComposer value="  Which fields are empty?  " onSubmit={onSubmit} />)

    await userEvent.click(screen.getByRole("button", { name: "Send" }))

    expect(onSubmit).toHaveBeenCalledWith("Which fields are empty?")
  })

  test("Enter in the field submits", async () => {
    const onSubmit = vi.fn()
    render(<ChatComposer value="Which fields are empty?" onSubmit={onSubmit} />)

    await userEvent.type(screen.getByRole("textbox"), "{Enter}")

    expect(onSubmit).toHaveBeenCalledWith("Which fields are empty?")
  })

  test("an empty submit never arrives", async () => {
    const onSubmit = vi.fn()
    render(
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
        }}
      >
        <ChatComposer value="   " onSubmit={onSubmit} />
      </form>,
    )

    await userEvent.type(screen.getByRole("textbox"), "{Enter}")

    expect(onSubmit).not.toHaveBeenCalled()
  })

  test("a caller's own onChange still runs", async () => {
    const onChange = vi.fn()
    const onValueChange = vi.fn()
    render(<ChatComposer value="" onChange={onChange} onValueChange={onValueChange} />)

    await userEvent.type(screen.getByRole("textbox"), "d")

    expect(onChange).toHaveBeenCalled()
    expect(onValueChange).toHaveBeenCalled()
  })

  test("a disabled composer sends nothing", async () => {
    const onSubmit = vi.fn()
    render(<ChatComposer value="Which fields are empty?" disabled onSubmit={onSubmit} />)

    expect(screen.getByRole("textbox")).toBeDisabled()
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
    await userEvent.type(screen.getByRole("textbox"), "{Enter}")

    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe("focus and awkward content", () => {
  // :focus would put a ring on every mouse click.
  test("the ring is on focus-visible and never on focus", () => {
    const { container } = render(<ChatComposer value="hi" />)

    const form = container.querySelector('[data-slot="chat-composer"]')
    expect(form?.className).toContain("has-[input:focus-visible]:outline-focus-ring")
    expect(form?.className).not.toMatch(/(^|\s)focus:/)
    expect(screen.getByRole("textbox").className).not.toContain("outline-focus-ring")

    const send = screen.getByRole("button", { name: "Send" })
    expect(send.className).toContain("focus-visible:outline-focus-ring")
  })

  test("a long question scrolls inside the field rather than growing it", () => {
    render(<ChatComposer value={AWKWARD.unbreakableWord} className="max-w-sm" />)

    const field = screen.getByRole("textbox")
    expect(field).toHaveValue(AWKWARD.unbreakableWord)
    expect(field).toHaveClass("h-11", "w-full")
  })
})

test("it passes the accessibility checker, empty and full", async () => {
  const { container } = render(
    <main>
      <ChatComposer value="" />
      <ChatComposer value="Which fields are empty?" />
      <ChatComposer value="Which fields are empty?" disabled />
    </main>,
  )

  expect(await axe(container)).toHaveNoViolations()
})

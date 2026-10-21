import { render, screen } from "@testing-library/react"
import { axe } from "jest-axe"
import { describe, expect, test } from "vitest"

import { AWKWARD } from "@/test/awkward-content"
import { ChatAnswer, ChatQuestion, ChatThread, type ChatMessage } from "./chat-thread"

const PAIR: readonly ChatMessage[] = [
  { id: "q1", role: "question", text: "Which fields are empty?" },
  { id: "a1", role: "answer", text: "Three columns have no values." },
]

describe("what a ChatThread is", () => {
  test("it is a live log of the conversation", () => {
    render(<ChatThread messages={PAIR} />)

    const thread = screen.getByRole("log")
    expect(thread).toHaveAttribute("data-slot", "chat-thread")
    expect(thread).toHaveTextContent("Which fields are empty?")
    expect(thread).toHaveTextContent("Three columns have no values.")
  })

  test("questions read down the right, answers down the left", () => {
    render(<ChatThread messages={PAIR} />)

    const question = screen.getByText("Which fields are empty?").closest('[data-slot="chat-question"]')
    expect(question).toHaveClass("self-end", "bg-text")

    const answer = screen
      .getByText("Three columns have no values.")
      .closest('[data-slot="chat-answer"]')
    expect(answer).toHaveClass("self-start", "bg-muted")
  })

  test("the question's text reads on its ink fill", () => {
    render(<ChatThread messages={PAIR} />)

    expect(screen.getByText("Which fields are empty?")).toHaveClass("text-page")
  })

  test("an empty thread is the live region with nothing in it", () => {
    render(<ChatThread messages={[]} />)

    const thread = screen.getByRole("log")
    expect(thread).toBeInTheDocument()
    expect(thread).toBeEmptyDOMElement()
  })

  test("every part carries a data-slot", () => {
    const { container } = render(<ChatThread messages={PAIR} thinking />)

    for (const slot of ["chat-thread", "chat-question", "chat-answer"]) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument()
    }
  })

  test("className sizes the thread's box", () => {
    render(<ChatThread messages={[]} className="max-w-md" />)

    expect(screen.getByRole("log")).toHaveClass("max-w-md")
  })
})

describe("thinking", () => {
  test("it reads as thinking, never as an answer", () => {
    render(<ChatThread messages={PAIR} thinking />)

    const bubble = screen.getByText("Thinking…").closest('[data-slot="chat-answer"]')
    expect(bubble).toHaveAttribute("data-state", "thinking")
    expect(screen.getByText("Thinking…")).toHaveClass("text-quiet")
  })

  test("thinking alone still shows the thread", () => {
    render(<ChatThread messages={[]} thinking />)

    expect(screen.getByRole("log")).toHaveTextContent("Thinking…")
  })

  test("at rest there is no thinking bubble", () => {
    render(<ChatThread messages={PAIR} />)

    expect(screen.queryByText("Thinking…")).not.toBeInTheDocument()
  })
})

describe("the pieces on their own", () => {
  test("a question and an answer compose without a thread", () => {
    render(
      <div>
        <ChatQuestion>Which fields are empty?</ChatQuestion>
        <ChatAnswer>Three columns have no values.</ChatAnswer>
      </div>,
    )

    expect(screen.getByText("Which fields are empty?").closest("div")).toHaveAttribute(
      "data-slot",
      "chat-question",
    )
    expect(screen.getByText("Three columns have no values.").closest("div")).toHaveAttribute(
      "data-slot",
      "chat-answer",
    )
  })
})

describe("awkward content", () => {
  test("a pasted answer keeps its newlines instead of collapsing", () => {
    render(
      <ChatThread
        messages={[{ id: "a1", role: "answer", text: "One.\nTwo." }]}
      />,
    )

    // Exact textContent: the default matcher normalises the newline away,
    // and the tag keeps the thread and bubble out of the match.
    const answer = screen.getByText(
      (_, node) => node?.tagName === "P" && node?.textContent === "One.\nTwo.",
    )
    expect(answer).toHaveClass("whitespace-pre-wrap")
  })

  test("an unbreakable word wraps rather than widening the panel", () => {
    render(
      <ChatThread messages={[{ id: "q1", role: "question", text: AWKWARD.unbreakableWord }]} />,
    )

    expect(screen.getByText(AWKWARD.unbreakableWord)).toHaveClass("wrap-break-word")
  })
})

test("it passes the accessibility checker, empty and full", async () => {
  const { container } = render(
    <main>
      <ChatThread messages={[]} />
      <ChatThread messages={PAIR} thinking />
    </main>,
  )

  expect(await axe(container)).toHaveNoViolations()
})

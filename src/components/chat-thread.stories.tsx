import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ChatAnswer, ChatQuestion, ChatThread, type ChatMessage } from "./chat-thread"

/**
 * The messages of a chat: questions down the right on an ink fill, answers
 * down the left on the muted fill, newest last. It takes data, so it owns its
 * states — an empty thread is only the live region, and `thinking` appends
 * the thinking bubble.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: ChatThread,
  /* `messages` is required on the component, so without a default here every
     story below would have to declare args it does not use — each one renders
     its own thread instead. */
  args: { messages: [] },
} satisfies Meta<typeof ChatThread>

export default meta

type Story = StoryObj<typeof meta>

/** No messages yet: the live region with nothing in it, collapsing to no height. */
export const Empty: Story = {
  render: () => (
    <div className="max-w-md">
      <ChatThread messages={[]} />
    </div>
  ),
}

/** The state between sending and the answer arriving — quiet text, never an answer bubble. */
export const Thinking: Story = {
  render: () => (
    <div className="max-w-md">
      <ChatThread messages={PAIR} thinking />
    </div>
  ),
}

/** Two turns: each question finds its answer above the next question. */
export const MultiTurn: Story = {
  render: () => (
    <div className="max-w-md">
      <ChatThread messages={MULTI} />
    </div>
  ),
}

/** The pieces compose without the thread — a question and an answer on their own. */
export const Pieces: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-2">
      <ChatQuestion>Which fields are empty?</ChatQuestion>
      <ChatAnswer>Three columns have no values.</ChatAnswer>
    </div>
  ),
}

const PAIR: readonly ChatMessage[] = [
  { id: "q1", role: "question", text: "Which fields are empty?" },
  { id: "a1", role: "answer", text: "Three columns have no values." },
]

const MULTI: readonly ChatMessage[] = [
  { id: "q1", role: "question", text: "Which fields are empty?" },
  { id: "a1", role: "answer", text: "Three columns have no values." },
  { id: "q2", role: "question", text: "And which of those used to be required?" },
  {
    id: "a2",
    role: "answer",
    text: "The middle name column.\nIt stopped being required in March, and a third of its values came from an import that never filled it.",
  },
]

import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"

import { Button } from "./button"
import { ChatComposer } from "./chat-composer"
import { ChatPanel } from "./chat-panel"
import { ChatThread, type ChatMessage } from "./chat-thread"
import { Text } from "./text"

/**
 * The floating box a thread and a composer live in, pinned to an anchor.
 * `useAnchoredPosition` does the pinning and `autoUpdate` re-pins on scroll
 * and resize, so the panel glues to its anchor rather than detaching — and
 * the portal onto `document.body` means neither a scrolling pane nor a
 * `backdrop-filter` ancestor can clip it.
 *
 * The panel takes children, not messages: thread plus composer, composed at
 * the call site. Open state stays with the caller too.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: ChatPanel,
  /* `anchor` is required on the component, so without a default here every
     story below would have to declare args it does not use — each one renders
     its own anchored panel instead. */
  args: { anchor: null },
} satisfies Meta<typeof ChatPanel>

export default meta

type Story = StoryObj<typeof meta>

/** The whole thing: a thread, a thinking state and a composer, anchored to a button. */
export const Complete: Story = {
  render: () => <AnchoredThread />,
}

/**
 * The anchor sits midway down a scrolling pane. Scroll the pane and the
 * panel re-pins every frame instead of detaching — that is `autoUpdate`,
 * not a scroll listener on this story. Scroll the anchor fully out of view
 * and the panel hides until it returns — that is `hide`, not unmounting.
 */
export const SurvivesScrolling: Story = {
  render: () => (
    <div>
      <Text tone="quiet" size="sm" className="mb-2">
        Scroll the pane below: the panel stays pinned to its button.
      </Text>
      <div className="bg-page h-96 overflow-y-auto rounded-lg border border-border p-4">
        <div className="flex h-[36rem] flex-col justify-center">
          <AnchoredThread />
        </div>
      </div>
    </div>
  ),
}

function AnchoredThread() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(true)
  const [messages, setMessages] = useState<readonly ChatMessage[]>(SEED)
  const [thinking, setThinking] = useState(false)
  const [value, setValue] = useState("")

  return (
    <div>
      <Button
        ref={setAnchor}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? "Close the thread" : "Ask about the data"}
      </Button>
      {open && anchor ? (
        <ChatPanel anchor={anchor} placement="bottom-start">
          <ChatThread messages={messages} thinking={thinking} />
          <ChatComposer
            value={value}
            onValueChange={setValue}
            onSubmit={(question) => {
              const id = `${Date.now()}`
              setMessages((prev) => [...prev, { id: `q-${id}`, role: "question", text: question }])
              setValue("")
              setThinking(true)
              window.setTimeout(() => {
                setMessages((prev) => [
                  ...prev,
                  { id: `a-${id}`, role: "answer", text: CANNED_ANSWER },
                ])
                setThinking(false)
              }, 1200)
            }}
          />
        </ChatPanel>
      ) : null}
    </div>
  )
}

const SEED: readonly ChatMessage[] = [
  { id: "q1", role: "question", text: "Which fields are empty?" },
  { id: "a1", role: "answer", text: "Three columns have no values." },
]

const CANNED_ANSWER = "The middle name column — it stopped being required in March."

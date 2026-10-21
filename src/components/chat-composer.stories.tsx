import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"

import { ChatComposer } from "./chat-composer"
import { H4 } from "./text"
import { VStack } from "./stack"

/**
 * A question field with its send button. Strictly controlled — the caller
 * owns the text, the composer only asks for the new one — so the send button
 * can read the prop and stay disabled over an empty field.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: ChatComposer,
  /* `value` is required on the component, so without a default here every
     story below would have to declare args it does not use — each one renders
     its own stateful Field instead. */
  args: { value: "" },
} satisfies Meta<typeof ChatComposer>

export default meta

type Story = StoryObj<typeof meta>

/** Empty, so the send sits disabled — the state every thread starts in. */
export const Empty: Story = {
  render: () => (
    <div className="max-w-md">
      <Field initial="" />
    </div>
  ),
}

/** Type and the send enables; Enter or press asks the question below. */
export const Conversation: Story = {
  render: () => {
    const [asked, setAsked] = useState<readonly string[]>([])

    return (
      <VStack gap={3} className="max-w-md" align="start">
        <Field initial="Which fields are empty?" onAsk={(question) => setAsked((prev) => [...prev, question])} />
        {asked.length > 0 ? (
          <VStack gap={1}>
            {asked.map((question, index) => (
              <H4 key={`${index}-${question}`} size="sm">
                Asked: {question}
              </H4>
            ))}
          </VStack>
        ) : null}
      </VStack>
    )
  },
}

/**
 * Rest, hover, focus and disabled. The forced state is `focus-visible`, never
 * `focus`: asking for `focus` shows nothing, and the natural wrong fix puts a
 * ring on every mouse click.
 */
export const States: Story = {
  render: () => (
    <VStack gap={5} className="max-w-md">
      {STATES.map(({ label, className, initial, disabled }) => (
        <VStack key={label} gap={2} align="start">
          <H4 size="sm">{label}</H4>
          <div className={className}>
            <Field initial={initial} disabled={disabled} className="w-80" />
          </div>
        </VStack>
      ))}
    </VStack>
  ),
  parameters: {
    pseudo: {
      hover: ['.state-hover [data-slot="chat-composer-send"]'],
      focusVisible: ['.state-focus [data-slot="chat-composer-input"]'],
    },
  },
}

/** The caller owns the text; the field only asks for the new one. */
function Field({
  initial = "",
  onAsk,
  ...props
}: {
  initial?: string
  onAsk?: (question: string) => void
} & Omit<Parameters<typeof ChatComposer>[0], "value" | "onValueChange" | "onSubmit">) {
  const [value, setValue] = useState(initial)

  return (
    <ChatComposer
      value={value}
      onValueChange={setValue}
      onSubmit={(question) => {
        onAsk?.(question)
        setValue("")
      }}
      {...props}
    />
  )
}

// The addon matches by selector, so each row carries the class its rule names.
const STATES: readonly { label: string; className: string; initial: string; disabled?: boolean }[] = [
  { label: "rest", className: "state-rest", initial: "Which fields are empty?" },
  { label: "hover", className: "state-hover", initial: "Which fields are empty?" },
  { label: "focus-visible", className: "state-focus", initial: "" },
  { label: "disabled", className: "state-disabled", initial: "Which fields are empty?", disabled: true },
]

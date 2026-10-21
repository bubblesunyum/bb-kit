import { useRef, useState, type ChangeEvent } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { SearchIcon } from "lucide-react"

import { GhostButton } from "./button"
import { ExpandingInput } from "./expanding-input"
import { HStack, VStack } from "./stack"
import { H4 } from "./text"

/**
 * An input that grows out of nothing beside its trigger. The trigger is the
 * caller's — here a search button — and the animation is the component's:
 * collapsed the field is zero wide with no border or padding, open it
 * animates width, padding and opacity together over one 200ms transition.
 *
 * No story pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: ExpandingInput,
} satisfies Meta<typeof ExpandingInput>

export default meta

type Story = StoryObj<typeof meta>

/**
 * Shut until the reader asks. The trigger sits alone — the field occupies
 * nothing, and a keyboard user tabs straight past it: collapsed it is inert,
 * off the tab order and hidden from screen readers.
 */
export const Collapsed: Story = {
  render: () => (
    <HStack align="center" gap={2} className="@container">
      <GhostButton aria-label="Search" aria-expanded={false}>
        <SearchIcon aria-hidden />
      </GhostButton>
      <ExpandingInput placeholder="Search" />
    </HStack>
  ),
}

/**
 * Open through `defaultOpen` — uncontrolled, the trigger owns it after this.
 * The ring is forced with `focus-visible`, never `focus`: asking for `focus`
 * shows nothing, and the natural wrong fix puts a ring on every mouse click.
 */
export const Open: Story = {
  render: () => (
    <HStack align="center" gap={2} className="@container">
      <GhostButton aria-label="Search" aria-expanded>
        <SearchIcon aria-hidden />
      </GhostButton>
      <ExpandingInput defaultOpen defaultValue="design systems" placeholder="Search" />
    </HStack>
  ),
  parameters: { pseudo: { focusVisible: ["input"] } },
}

/**
 * The working pair: the button toggles, Escape in the field asks to close,
 * and closing returns focus to the trigger — that return trip is the
 * caller's, because the trigger is. Toggle twice quickly to watch the
 * interruption answer: one shared 200ms transition reverses from wherever it
 * is, so width and opacity never strand out of phase.
 */
export const Toggling: Story = {
  render: () => <ToggleRow />,
}

/**
 * A 176px container around an open field. The target width is
 * `min(17.5rem, 100cqw)`, so the field caps at the container instead of
 * overflowing it — the container query answer to fusebox's viewport read.
 * The row carrying `@container` is what makes the cap toolbar-relative.
 */
export const InNarrowContainer: Story = {
  render: () => (
    <HStack align="center" gap={2} className="@container w-44">
      <GhostButton aria-label="Search" aria-expanded>
        <SearchIcon aria-hidden />
      </GhostButton>
      <ExpandingInput defaultOpen defaultValue="design systems" placeholder="Search" />
    </HStack>
  ),
}

/** Every part bends from outside — Rule 6, and the part has a data-slot. */
export const Overridden: Story = {
  render: () => (
    <VStack align="start" gap={4}>
      <HStack align="center" gap={2} className="@container">
        <GhostButton aria-label="Search" aria-expanded>
          <SearchIcon aria-hidden />
        </GhostButton>
        <ExpandingInput defaultOpen defaultValue="square ends" className="rounded-none" placeholder="Search" />
      </HStack>
    </VStack>
  ),
}

function ToggleRow() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("")
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <VStack gap={2}>
      <HStack align="center" gap={2} className="@container">
        <GhostButton
          ref={trigger}
          aria-label="Search"
          aria-expanded={open}
          onClick={() => setOpen((was) => !was)}
        >
          <SearchIcon aria-hidden />
        </GhostButton>
        <ExpandingInput
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            if (!next) trigger.current?.focus()
          }}
          value={value}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
          placeholder="Search"
        />
      </HStack>
      <H4 size="sm">{open ? "open — type, or press Escape to close" : "collapsed — press the trigger"}</H4>
    </VStack>
  )
}

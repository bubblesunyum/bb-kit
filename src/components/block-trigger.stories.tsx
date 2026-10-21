import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { AWKWARD } from "@/test/awkward-content"
import { BlockTrigger } from "./block-trigger"
import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"

/**
 * A block trigger with a wrapping label. The chevron is inline, so it rides at
 * the end of the last line — short label or three-line label, closed or open.
 *
 * No story pins a palette or a mode; the toolbar supplies both. Switch to the
 * clashing palette with the Wrapping story open: the label and the chevron
 * have to stay readable there too.
 */
const meta = {
  component: BlockTrigger,
} satisfies Meta<typeof BlockTrigger>

export default meta

type Story = StoryObj<typeof meta>

/** The default: a short label, closed, and nothing asked for. */
export const Defaults: Story = {
  render: () => <BlockTrigger>Field name</BlockTrigger>,
}

/**
 * The whole point of the component. The short label keeps its chevron on the
 * same line; the long label wraps to three lines and the chevron sits at the
 * end of the last one, not stranded in a column of its own.
 */
export const Wrapping: Story = {
  render: () => (
    <VStack gap={3}>
      <BlockTrigger className="max-w-52">Field name</BlockTrigger>
      <BlockTrigger className="max-w-52">
        A field name that keeps going until it has wrapped across three lines in a narrow column
      </BlockTrigger>
    </VStack>
  ),
}

/**
 * Open is a state, not a second component. The chevron turns 180° and still
 * rides inline — at the end of the last line, not dropped to its own row.
 */
export const Open: Story = {
  render: () => (
    <VStack gap={3}>
      <BlockTrigger open className="max-w-52">
        Field name
      </BlockTrigger>
      <BlockTrigger open className="max-w-52">
        A field name that keeps going until it has wrapped across three lines in a narrow column
      </BlockTrigger>
    </VStack>
  ),
}

/**
 * The chevron's angle derives from what the trigger opens: the opener already
 * knows, so the trigger takes `open` rather than naming a direction.
 */
export const AsAControl: Story = {
  render: () => <Toggle />,
}

/**
 * Rest, hover, focus and disabled, all at once. Only one element on a page
 * can hold focus, so the states are forced rather than performed — and the
 * forced state is `focus-visible`, never `focus`: asking for `focus` shows
 * nothing here, and the natural wrong fix is to restyle the trigger to
 * `:focus`, which puts a ring on every mouse click. There is no press row:
 * the trigger carries no `active:` styling, so press renders as rest.
 */
export const States: Story = {
  render: () => (
    <VStack gap={5}>
      {STATES.map(({ label, className, disabled }) => (
        <VStack key={label} gap={2}>
          <H4 size="sm">{label}</H4>
          <HStack align="center" gap={3} className={className}>
            <BlockTrigger disabled={disabled} className="max-w-52">
              A field name long enough to wrap
            </BlockTrigger>
          </HStack>
        </VStack>
      ))}
    </VStack>
  ),
  parameters: {
    pseudo: {
      hover: [".state-hover button"],
      focusVisible: [".state-focus button"],
    },
  },
}

/**
 * Trigger labels come from whatever wrote the field, so a trigger gets given
 * words nobody sized it for. A long label wraps, an unbreakable word breaks
 * anywhere rather than spilling, and the chevron follows both.
 */
export const AwkwardContent: Story = {
  render: () => (
    <VStack align="start" gap={4}>
      <BlockTrigger className="max-w-sm">{AWKWARD.longTitle}</BlockTrigger>
      <BlockTrigger className="max-w-sm">{AWKWARD.unbreakableWord}</BlockTrigger>
      <BlockTrigger>{AWKWARD.oneCharacter}</BlockTrigger>
    </VStack>
  ),
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <VStack align="start" gap={3}>
      <BlockTrigger className="rounded-none">Square</BlockTrigger>
      <BlockTrigger className="max-w-52 text-lg">
        A larger label that still wraps with its chevron inline
      </BlockTrigger>
    </VStack>
  ),
}

/** The caller owns the open state; the trigger only asks for its angle. */
function Toggle() {
  const [open, setOpen] = useState(false)

  return (
    <VStack align="start" gap={2}>
      <BlockTrigger open={open} onClick={() => setOpen((next) => !next)} className="max-w-52">
        A field name that keeps going until it wraps
      </BlockTrigger>
      <Text tone="quiet" size="sm">
        {open ? "open" : "closed"}
      </Text>
    </VStack>
  )
}

// The addon matches by selector, so each row carries the class its rule names.
const STATES: readonly { label: string; className: string; disabled?: boolean }[] = [
  { label: "rest", className: "state-rest" },
  { label: "hover", className: "state-hover" },
  { label: "focus-visible", className: "state-focus" },
  { label: "disabled", className: "state-disabled", disabled: true },
]

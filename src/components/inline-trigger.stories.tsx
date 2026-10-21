import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { InlineTrigger } from "./inline-trigger"
import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"

/**
 * A value that opens something, inline in a row of text. The clickable box
 * reaches past the text — 6px 8px of padding cancelled by negative margin,
 * falling 4px short horizontally so the open wash and ring clear the
 * neighbouring words.
 *
 * No story pins a palette or a mode; the toolbar supplies both. Switch to the
 * clashing palette with RestAndOpen showing: the wash, the ring and the
 * chevron all have to survive there too.
 */
const meta = {
  component: InlineTrigger,
} satisfies Meta<typeof InlineTrigger>

export default meta

type Story = StoryObj<typeof meta>

/** The default: collapsed, medium weight, nothing asked for. */
export const Defaults: Story = {
  render: () => <InlineTrigger>Region</InlineTrigger>,
}

/**
 * Rest beside open. The ring is inset 1px in the primary role and the chevron
 * has turned down — and both buttons occupy exactly the same box, which is
 * the whole point of the negative-margin trick.
 */
export const RestAndOpen: Story = {
  render: () => (
    <HStack align="center" gap={4}>
      <InlineTrigger>Region</InlineTrigger>
      <InlineTrigger open>Region</InlineTrigger>
    </HStack>
  ),
}

/**
 * Rest, hover, focus-visible and open, each in place. Only one element on a
 * page can hold focus, so the focus state is forced — and the forced state is
 * `focus-visible`, never `focus`: asking for `focus` shows nothing, and the
 * natural wrong fix puts a ring on every mouse click.
 */
export const States: Story = {
  render: () => (
    <VStack gap={5}>
      {STATES.map(({ label, className, open }) => (
        <VStack key={label} gap={2}>
          <H4 size="sm">{label}</H4>
          <HStack align="center" gap={3} className={className}>
            <InlineTrigger open={open}>Region</InlineTrigger>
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
 * Where it lives: mid-sentence, mid-row. The second line is open, and the
 * words around it keep their distance: the padding that widens the hit area
 * is pulled back out of flow by negative margin, 4px short of itself, so the
 * open wash fills the inter-word space without touching the words.
 */
export const InASentence: Story = {
  render: () => (
    <VStack gap={3}>
      <Text>
        Showing <InlineTrigger>10 per page</InlineTrigger> of 248 rows
      </Text>
      <Text>
        Showing <InlineTrigger open>10 per page</InlineTrigger> of 248 rows
      </Text>
    </VStack>
  ),
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <HStack align="center" gap={3}>
      <InlineTrigger className="rounded-none">Square corners</InlineTrigger>
      <InlineTrigger className="text-sm">Smaller text</InlineTrigger>
    </HStack>
  ),
}

// The addon matches by selector, so each row carries the class its rule names.
// Open is a prop, not a pseudo-state, so its row needs no selector.
const STATES: readonly { label: string; className: string; open?: boolean }[] = [
  { label: "rest", className: "state-rest" },
  { label: "hover", className: "state-hover" },
  { label: "focus-visible", className: "state-focus" },
  { label: "open", className: "state-open", open: true },
]

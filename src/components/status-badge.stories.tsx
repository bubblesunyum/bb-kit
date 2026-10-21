import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { HStack } from "./stack"
import { StatusBadge } from "./status-badge"

/**
 * A read-only status pill — ink on a soft tint. Not a `Badge`: a `Badge` is a
 * pressable button, this is a plain span, so it never takes focus and carries
 * no pressed state.
 *
 * No story pins a palette or a mode; the toolbar supplies both. Flip the mode
 * with the Tones story open: all four have to stay readable there too.
 */
const meta = {
  component: StatusBadge,
} satisfies Meta<typeof StatusBadge>

export default meta

type Story = StoryObj<typeof meta>

/** All four tones. `quiet` is the default and the neutral. */
export const Tones: Story = {
  render: () => (
    <HStack align="center" gap={2}>
      <StatusBadge tone="success">Live</StatusBadge>
      <StatusBadge tone="caution">Beta</StatusBadge>
      <StatusBadge tone="danger">Down</StatusBadge>
      <StatusBadge>Draft</StatusBadge>
    </HStack>
  ),
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <HStack align="center" gap={2}>
      <StatusBadge className="rounded-full">Round ends</StatusBadge>
      <StatusBadge tone="success" className="text-xs normal-case">
        Larger, lowercase
      </StatusBadge>
    </HStack>
  ),
}

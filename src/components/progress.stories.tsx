import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Progress } from "./progress"
import { HStack, VStack } from "./stack"
import { Text } from "./text"

/**
 * How far something has got, painted in roles rather than colours — so both
 * modes come for free. No story pins a palette or a mode; the toolbar supplies
 * both.
 *
 * The percentage label is not part of the component. It is `HStack` + `Text`
 * at the call site, where the number's meaning is known.
 */
const meta = {
  component: Progress,
} satisfies Meta<typeof Progress>

export default meta

type Story = StoryObj<typeof meta>

/** A value of a max, and the bar works out the percentage — including a custom max. */
export const Determinate: Story = {
  render: () => (
    <VStack gap={4} className="max-w-sm">
      <Progress value={25} />
      <Progress value={60} />
      <Progress value={3} max={4} />
      <Progress value={100} />
    </VStack>
  ),
}

/**
 * The label row lives at the call site: the job on the left, the percentage
 * right-aligned in tabular figures so it does not jitter as it climbs.
 */
export const WithPercentageLabel: Story = {
  render: () => (
    <VStack gap={2} className="max-w-sm">
      <HStack justify="between">
        <Text size="sm">Uploading photos</Text>
        <Text size="sm" tone="quiet" className="tabular-nums">
          60%
        </Text>
      </HStack>
      <Progress value={60} />
    </VStack>
  ),
}

/** No value, or an explicit null: the whole bar pulses instead of claiming a position. */
export const Indeterminate: Story = {
  render: () => (
    <VStack gap={4} className="max-w-sm">
      <Progress />
      <Progress value={null} />
    </VStack>
  ),
}

/** Every part bends from outside — Rule 6. The fill answers to its data-slot. */
export const Overridden: Story = {
  render: () => (
    <VStack gap={4} className="max-w-sm">
      <Progress value={60} className="h-4" />
      <Progress value={60} className="[&_[data-slot='progress-fill']]:bg-highlight" />
    </VStack>
  ),
}

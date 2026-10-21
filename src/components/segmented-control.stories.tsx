import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"
import { SegmentedControl, ToolbarSegmentedControl } from "./segmented-control"

/**
 * One option on, the rest off — a radiogroup wearing the track-and-thumb
 * paint. Arrows move the selection, the row is a single tab stop.
 *
 * No story pins a palette or a mode; the toolbar supplies both. Switch to the
 * clashing palette with the Selection story open: the thumb has to stay
 * tellable from the track in all four combinations at once.
 */
const meta = {
  component: SegmentedControl,
  /* `value` and `options` are required on the component, so without defaults
     here each story would have to declare args it does not use — they all
     render the row directly instead. */
  args: {
    "aria-label": "Range",
    value: "week",
    options: [
      { value: "day", label: "Day", count: 12 },
      { value: "week", label: "Week", count: 84 },
      { value: "month", label: "Month", count: 365 },
    ],
  },
} satisfies Meta<typeof SegmentedControl>

export default meta

type Story = StoryObj<typeof meta>

/** The default: the range above a chart, counts and all, week on. */
export const Defaults: Story = {
  render: () => <SegmentedControl aria-label="Range" value="week" options={RANGES} />,
}

/** The toolbar form: the selection inverts to ink on page. */
export const Toolbar: Story = {
  render: () => (
    <ToolbarSegmentedControl aria-label="Range" value="week" options={RANGES} />
  ),
}

/**
 * Both forms side by side, so the inversion reads as one decision rather than
 * two components drifting apart.
 */
export const BothForms: Story = {
  render: () => (
    <VStack gap={4}>
      <SegmentedControl aria-label="Range" value="month" options={RANGES} />
      <ToolbarSegmentedControl aria-label="Range" value="month" options={RANGES} />
    </VStack>
  ),
}

/** The options are data, so a row without counts is the same row. */
export const WithoutCounts: Story = {
  render: () => (
    <VStack gap={4}>
      <SegmentedControl aria-label="View" value="board" options={VIEWS} />
      <ToolbarSegmentedControl aria-label="View" value="board" options={VIEWS} />
    </VStack>
  ),
}

/** The caller owns which option is on; the row only asks for the next one. */
export const AsAModeSwitch: Story = {
  render: () => <ModeSwitch />,
}

/**
 * Rest, hover and focus-visible, in both forms at once. Only one
 * element on a page can hold focus, so the states are forced — and the forced
 * state is `focus-visible`, never `focus`: asking for `focus` shows nothing,
 * and the natural wrong fix puts a ring on every mouse click.
 *
 * No press row: the options set no `active:` styling, so there is nothing to
 * show for it.
 */
export const States: Story = {
  render: () => (
    <VStack gap={5}>
      {STATES.map(({ label, className }) => (
        <VStack key={label} gap={2}>
          <H4 size="sm">{label}</H4>
          <HStack align="start" gap={4} className={className}>
            <SegmentedControl aria-label="Range" value="week" options={RANGES} />
            <ToolbarSegmentedControl aria-label="Range" value="week" options={RANGES} />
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

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <SegmentedControl
      aria-label="Range"
      value="week"
      options={RANGES}
      className="rounded-full [&_[data-slot=segmented-control-item]]:rounded-full"
    />
  ),
}

/** The caller owns the selection; the row only asks for the next one. */
function ModeSwitch() {
  const [range, setRange] = useState("week")

  return (
    <VStack align="start" gap={3}>
      <SegmentedControl
        aria-label="Range"
        value={range}
        onValueChange={setRange}
        options={RANGES}
      />
      <Text tone="quiet" size="sm">
        showing the last {range}
      </Text>
    </VStack>
  )
}

// The addon matches by selector, so each row carries the class its rule names.
const STATES = [
  { label: "rest", className: "state-rest" },
  { label: "hover", className: "state-hover" },
  { label: "focus-visible", className: "state-focus" },
] as const

const RANGES = [
  { value: "day", label: "Day", count: 12 },
  { value: "week", label: "Week", count: 84 },
  { value: "month", label: "Month", count: 365 },
] as const

const VIEWS = [
  { value: "board", label: "Board" },
  { value: "table", label: "Table" },
  { value: "timeline", label: "Timeline" },
] as const

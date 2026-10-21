import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"

import { Button } from "./button"
import { Popover, PopoverPanel, PopoverTrigger } from "./popover"
import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"

/**
 * A panel anchored to a trigger, on Radix. Escape and click-outside close it
 * and focus returns to the trigger; the panel portals onto `document.body`,
 * so neither a scrolling ancestor nor a `backdrop-filter` one can clip it.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: Popover,
  decorators: [
    (Story) => (
      <div className="bg-page min-h-72 p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Popover>

export default meta

type Story = StoryObj<typeof meta>

/** Closed until pressed. This is the form most call sites want. */
export const Defaults: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button>Details</Button>
      </PopoverTrigger>
      <PopoverPanel>
        <Text>A short panel, open on press and closed on Escape or outside press.</Text>
      </PopoverPanel>
    </Popover>
  ),
}

/** Open from the start, so the paint is visible without pressing anything. */
export const Open: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger asChild>
        <Button>Details</Button>
      </PopoverTrigger>
      <PopoverPanel>
        <VStack gap={2}>
          <H4 size="sm">Panel paint</H4>
          <Text tone="quiet" size="sm">
            Card fill, page text, a hairline edge and the floating shadow — the
            top step of the layer scale.
          </Text>
        </VStack>
      </PopoverPanel>
    </Popover>
  ),
}

/** The panel picks the side with room; each trigger names its preference. */
export const Sides: Story = {
  render: () => (
    <HStack align="center" gap={3} className="flex-wrap">
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <Popover key={side}>
          <PopoverTrigger asChild>
            <Button>{side}</Button>
          </PopoverTrigger>
          <PopoverPanel side={side} width={200}>
            <Text size="sm">Preferred side: {side}.</Text>
          </PopoverPanel>
        </Popover>
      ))}
    </HStack>
  ),
}

/** The width prop sets the panel before the viewport clamp. */
export const Widths: Story = {
  render: () => (
    <HStack align="start" gap={3} className="flex-wrap">
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Default 320</Button>
        </PopoverTrigger>
        <PopoverPanel>
          <Text size="sm">
            The default width fits a short menu or a paragraph without going
            narrow.
          </Text>
        </PopoverPanel>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <Button>Narrow 200</Button>
        </PopoverTrigger>
        <PopoverPanel width={200}>
          <Text size="sm">A compact panel for a short list.</Text>
        </PopoverPanel>
      </Popover>
    </HStack>
  ),
}

/**
 * The case the Portal exists for: the trigger sits inside a scrolling box
 * with a `backdrop-filter`, both of which would clip or trap a hand-placed
 * panel. The open panel renders above them, on `document.body`.
 */
export const InsideClippingAncestors: Story = {
  render: () => (
    <div className="max-h-48 overflow-auto rounded-lg border border-border p-4 backdrop-blur-md">
      <div className="h-40">
        <Text tone="quiet" size="sm">
          Scroll down — the trigger lives at the bottom of this box.
        </Text>
      </div>
      <Popover defaultOpen>
        <PopoverTrigger asChild>
          <Button>Trapped trigger</Button>
        </PopoverTrigger>
        <PopoverPanel>
          <Text size="sm">
            Unclipped: this panel is not inside the scrolling box above.
          </Text>
        </PopoverPanel>
      </Popover>
    </div>
  ),
}

/** Controlled use: the caller owns `open` and hears about every change. */
export const Controlled: Story = {
  render: function ControlledPopover() {
    const [open, setOpen] = useState(false)

    return (
      <VStack align="start" gap={3}>
        <Text tone="quiet" size="sm">
          The panel is {open ? "open" : "closed"}.
        </Text>
        <HStack gap={3}>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button>{open ? "Close" : "Open"}</Button>
            </PopoverTrigger>
            <PopoverPanel>
              <Text size="sm">Escape, outside press and the button all report back.</Text>
            </PopoverPanel>
          </Popover>
          <Button variant="ghost" onClick={() => setOpen((value) => !value)}>
            Toggle from outside
          </Button>
        </HStack>
      </VStack>
    )
  },
}

/**
 * Rest and keyboard focus on the trigger. The forced state is `focus-visible`,
 * never `focus`: asking for `focus` shows nothing, and the natural wrong fix
 * is to restyle the trigger to `:focus`, which rings on every mouse click.
 */
export const TriggerStates: Story = {
  render: () => (
    <VStack gap={5}>
      <VStack gap={2}>
        <H4 size="sm">rest</H4>
        <div className="state-rest">
          <Popover>
            <PopoverTrigger asChild>
              <Button>Details</Button>
            </PopoverTrigger>
            <PopoverPanel>
              <Text size="sm">Panel.</Text>
            </PopoverPanel>
          </Popover>
        </div>
      </VStack>
      <VStack gap={2}>
        <H4 size="sm">focus-visible</H4>
        <div className="state-focus">
          <Popover>
            <PopoverTrigger asChild>
              <Button>Details</Button>
            </PopoverTrigger>
            <PopoverPanel>
              <Text size="sm">Panel.</Text>
            </PopoverPanel>
          </Popover>
        </div>
      </VStack>
    </VStack>
  ),
  parameters: {
    pseudo: { focusVisible: [".state-focus button"] },
  },
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger asChild>
        <Button className="rounded-none">Square trigger</Button>
      </PopoverTrigger>
      <PopoverPanel className="max-w-48 rounded-none">
        <Text size="sm">A square panel with a narrower cap.</Text>
      </PopoverPanel>
    </Popover>
  ),
}

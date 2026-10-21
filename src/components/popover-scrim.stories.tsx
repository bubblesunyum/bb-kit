import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"

import { cn } from "@/lib/utils"
import { Button } from "./button"
import { PopoverPanel } from "./popover"
import { PopoverScrim } from "./popover-scrim"
import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"

/**
 * A popover over a scrim, with its trigger lifted above the dim. Open one and
 * the trigger stays at full paint while the page dims behind it, so trigger
 * and panel read as one piece.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: PopoverScrim,
  /* `trigger` and `children` are required on the component, so without
     defaults here each story would have to declare args it does not use —
     they all render their own PopoverScrim instead. */
  args: {
    trigger: <Button>Details</Button>,
    children: (
      <PopoverPanel>
        <Text>Panel.</Text>
      </PopoverPanel>
    ),
  },
  decorators: [
    (Story) => (
      <div className="bg-page min-h-72 p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PopoverScrim>

export default meta

type Story = StoryObj<typeof meta>

/** Closed until pressed. This is the form most call sites want. */
export const Defaults: Story = {
  render: () => (
    <PopoverScrim trigger={<Button>Details</Button>}>
      <PopoverPanel>
        <Text>A short panel, over a scrim, with its trigger lifted above it.</Text>
      </PopoverPanel>
    </PopoverScrim>
  ),
}

/**
 * Open from the start, so the scrim and the lifted trigger are visible
 * without pressing anything. The lift sits exactly over the in-place trigger —
 * same paint, same box — at the trigger step of the layer scale, between the
 * scrim and the panel.
 */
export const Open: Story = {
  render: () => (
    <PopoverScrim defaultOpen trigger={<Button>Details</Button>}>
      <PopoverPanel>
        <VStack gap={2}>
          <H4 size="sm">One piece</H4>
          <Text tone="quiet" size="sm">
            The trigger above is not dimmed: it is a second copy, lifted over
            the scrim at the trigger layer. Press it and the panel closes.
          </Text>
        </VStack>
      </PopoverPanel>
    </PopoverScrim>
  ),
}

/** Controlled use: the caller owns `open` and hears about every change. */
export const Controlled: Story = {
  render: function ControlledScrim() {
    const [open, setOpen] = useState(false)

    return (
      <VStack align="start" gap={3}>
        <Text tone="quiet" size="sm">
          The panel is {open ? "open" : "closed"}.
        </Text>
        <HStack gap={3}>
          <PopoverScrim open={open} onOpenChange={setOpen} trigger={<Button>{open ? "Close" : "Open"}</Button>}>
            <PopoverPanel>
              <Text size="sm">Escape, outside press and the button all report back.</Text>
            </PopoverPanel>
          </PopoverScrim>
          <Button variant="ghost" onClick={() => setOpen((value) => !value)}>
            Toggle from outside
          </Button>
        </HStack>
      </VStack>
    )
  },
}

/**
 * Rest and keyboard focus on the lifted trigger. The story opens from the
 * start so the lift exists; the forced state is `focus-visible`, never
 * `focus`: asking for `focus` shows nothing, and the natural wrong fix is to
 * restyle the lift to `:focus`, which rings on every mouse click.
 */
export const TriggerStates: Story = {
  render: () => (
    <VStack gap={5}>
      <VStack gap={2}>
        <H4 size="sm">rest</H4>
        <div className="state-rest">
          <PopoverScrim trigger={<Button>Details</Button>}>
            <PopoverPanel>
              <Text size="sm">Panel.</Text>
            </PopoverPanel>
          </PopoverScrim>
        </div>
      </VStack>
      <VStack gap={2}>
        <H4 size="sm">focus-visible on the lifted trigger</H4>
        <div className="state-focus">
          <PopoverScrim defaultOpen trigger={<Button>Details</Button>}>
            <PopoverPanel>
              <Text size="sm">Panel.</Text>
            </PopoverPanel>
          </PopoverScrim>
        </div>
      </VStack>
    </VStack>
  ),
  parameters: {
    pseudo: { focusVisible: ['.state-focus [data-slot="popover-scrim-lift"]'] },
  },
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <PopoverScrim
      defaultOpen
      trigger={<Button className="rounded-none">Square trigger</Button>}
      className="backdrop-blur-sm"
    >
      <PopoverPanel className="max-w-48 rounded-none">
        <Text size="sm">The lift copies the square trigger; the scrim blurs.</Text>
      </PopoverPanel>
    </PopoverScrim>
  ),
}

/**
 * Open in each corner: the lift sits exactly over the in-place trigger in all
 * four quadrants. One story per corner — open scrims in the same story would
 * focus-steal each other closed, so each corner gets its own.
 */
export const OpenTopLeft: Story = {
  render: () => (
    <Corner x="start" y="start" label="Top left." />
  ),
}

export const OpenTopRight: Story = {
  render: () => (
    <Corner x="end" y="start" label="Top right." />
  ),
}

export const OpenBottomLeft: Story = {
  render: () => (
    <Corner x="start" y="end" label="Bottom left." />
  ),
}

export const OpenBottomRight: Story = {
  render: () => (
    <Corner x="end" y="end" label="Bottom right." />
  ),
}

/** A trigger pinned to one corner of a tall box, open from the start. */
function Corner({ x, y, label }: { x: "start" | "end"; y: "start" | "end"; label: string }) {
  return (
    <div
      className={cn(
        "flex min-h-96",
        x === "start" ? "justify-start" : "justify-end",
        y === "start" ? "items-start" : "items-end",
      )}
    >
      <PopoverScrim defaultOpen trigger={<Button>Details</Button>}>
        <PopoverPanel>
          <Text size="sm">{label}</Text>
        </PopoverPanel>
      </PopoverScrim>
    </div>
  )
}

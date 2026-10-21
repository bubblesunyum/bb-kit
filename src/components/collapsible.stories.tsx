import { useEffect, useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible"
import { HStack, VStack } from "./stack"
import { H4, Text } from "./text"

/**
 * A section the reader opens and closes. The trigger is the eyebrow — a small
 * label with a chevron that turns 180 degrees — and the region grows and
 * collapses over the kit's normal 200ms.
 *
 * No story pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: Collapsible,
} satisfies Meta<typeof Collapsible>

export default meta

type Story = StoryObj<typeof meta>

/** Shut until the reader asks. The trigger reads quiet; the region is gone. */
export const Closed: Story = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsibleContent>
        <SectionBody />
      </CollapsibleContent>
    </Collapsible>
  ),
}

/** Starts open through `defaultOpen` — uncontrolled, the trigger owns it. */
export const Open: Story = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsibleContent>
        <SectionBody />
      </CollapsibleContent>
    </Collapsible>
  ),
}

/**
 * The animation frozen halfway: the open keyframes start at a −100ms delay,
 * which puts them at half of the 200ms run, and a paused play-state holds
 * them there. What a screenshot mid-toggle would catch — the region
 * half-grown. The chevron is a `transition-transform`, not keyframes, so
 * there is nothing to freeze: open, it already rests at its 180-degree end
 * state rather than caught mid-turn.
 */
export const MidTransition: Story = {
  render: () => <MidTransitionSection />,
}

/**
 * Mounts closed, then opens on the next frame: Radix pins
 * `animation-name: none` on mount-open content (its mount-animation
 * suppression), so a `defaultOpen` story never flies and no freeze can
 * catch it mid-flight. Opening post-mount runs the real keyframes, and
 * the inline pause below holds them at their midpoint.
 */
function MidTransitionSection() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <Collapsible open={open}>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      {/* Inline style, not classes: the content's own animation utility sets
          the `animation` shorthand, which resets play-state and beats a
          pausing class in the cascade. Inline style always wins. */}
      <CollapsibleContent style={{ animationDelay: "-100ms", animationPlayState: "paused" }}>
        <SectionBody />
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * Held from outside: `open` with `onOpenChange`, and a second control that
 * closes the section without touching the trigger. The readout always matches
 * the last toggle, whichever control made it.
 */
export const Controlled: Story = {
  render: () => <ControlledSection />,
}

/**
 * Rest, hover, focus and disabled on the trigger. Only one element on
 * a page can hold focus, so the states are forced — and the forced state is
 * `focus-visible`, never `focus`: asking for `focus` shows nothing, and the
 * natural wrong fix puts a ring on every mouse click.
 *
 * No press row: the trigger sets no `active:` styling, so there is nothing to
 * show for it.
 */
export const States: Story = {
  render: () => (
    <VStack gap={5}>
      {STATES.map(({ label, className, disabled }) => (
        <VStack key={label} gap={2}>
          <H4 size="sm">{label}</H4>
          <Collapsible>
            <CollapsibleTrigger disabled={disabled} className={className}>
              Details
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SectionBody />
            </CollapsibleContent>
          </Collapsible>
        </VStack>
      ))}
    </VStack>
  ),
  parameters: {
    pseudo: {
      hover: ["button.state-hover"],
      focusVisible: ["button.state-focus"],
    },
  },
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <Collapsible defaultOpen>
      <CollapsibleTrigger className="text-primary">Details</CollapsibleTrigger>
      <CollapsibleContent className="ps-4">
        <SectionBody />
      </CollapsibleContent>
    </Collapsible>
  ),
}

function SectionBody() {
  return (
    <VStack gap={2} className="max-w-sm pt-2">
      <Text size="sm">
        The section body is the caller&apos;s — any stack of content, at whatever
        height it takes. The region measures it and animates to exactly that.
      </Text>
      <Text tone="quiet" size="sm">
        A second line, so the half-grown frame in the MidTransition story has
        something to show.
      </Text>
    </VStack>
  )
}

function ControlledSection() {
  const [open, setOpen] = useState(false)

  return (
    <VStack align="start" gap={3}>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger>Details</CollapsibleTrigger>
        <CollapsibleContent>
          <SectionBody />
        </CollapsibleContent>
      </Collapsible>
      <HStack align="center" gap={3}>
        <Text tone="quiet" size="sm">
          {open ? "open" : "closed"}
        </Text>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md px-2 py-1 text-xs font-semibold tracking-[0.08em] text-quiet uppercase hover:bg-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Close from outside
        </button>
      </HStack>
    </VStack>
  )
}

// The addon matches by selector, so each row carries the class its rule names.
const STATES: readonly { label: string; className?: string; disabled?: boolean }[] = [
  { label: "rest" },
  { label: "hover", className: "state-hover" },
  { label: "focus-visible", className: "state-focus" },
  { label: "disabled", className: "state-disabled", disabled: true },
]

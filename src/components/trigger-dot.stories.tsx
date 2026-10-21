import { Bell } from "lucide-react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { TriggerDot } from "./trigger-dot"

/**
 * The unread dot on a trigger. No story pins a palette or a mode; the toolbar
 * supplies both. Flip palettes with either story open: the dot has to stay a
 * dot on both.
 */
const meta = {
  component: TriggerDot,
} satisfies Meta<typeof TriggerDot>

export default meta

type Story = StoryObj<typeof meta>

/** The default: on a card, where the card-coloured ring belongs. */
export const OnCard: Story = {
  render: () => (
    <div className="bg-card rounded-lg p-4">
      <Host>
        <TriggerDot />
      </Host>
    </div>
  ),
}

/**
 * Off the card the default ring reads as a halo, so the caller spends one
 * utility: `ring-page`. That override is the whole off-surface contract.
 */
export const OnPageBackground: Story = {
  render: () => (
    <div className="bg-page rounded-lg p-4">
      <Host>
        <TriggerDot className="ring-page" />
      </Host>
    </div>
  ),
}

/* Triggers land in Wave 2 beads 4–5; until then a plain icon button stands in
   as the relative host the dot seats against. */
function Host({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="relative inline-flex size-8 items-center justify-center rounded-md text-quiet"
    >
      <Bell aria-hidden className="size-5" />
      {children}
    </button>
  )
}

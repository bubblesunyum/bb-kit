import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button, GhostButton, PrimaryButton } from "./button"
import { Popover, PopoverPanel, PopoverTrigger } from "./popover"
import { Text } from "./text"
import { Toolbar, ToolbarCluster } from "./toolbar"

/**
 * The sticky head of a page: a title on the left, a group of controls on the
 * right that moves as one piece. The bar wraps rather than squeezes — at a
 * medium width the cluster drops to its own row, still right-aligned, and its
 * controls never deform internally.
 *
 * None of these stories pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: Toolbar,
  decorators: [
    (Story) => (
      <div className="bg-page min-h-72 p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Toolbar>

export default meta

type Story = StoryObj<typeof meta>

function Bar() {
  return (
    <Toolbar aria-label="Page">
      <Text size="sm" className="min-w-0 flex-1 font-medium wrap-anywhere">
        query-0142 — 12,408 rows
      </Text>
      <ToolbarCluster>
        <Text size="sm" tone="quiet" className="wrap-anywhere">
          3 of 12,408 selected
        </Text>
        <GhostButton size="sm">Save view</GhostButton>
        <PrimaryButton size="sm">Run query</PrimaryButton>
      </ToolbarCluster>
    </Toolbar>
  )
}

/** Everything on one row: the title stretches, the cluster sits right. */
export const FullWidth: Story = {
  render: () => <Bar />,
}

/**
 * The width where the cluster no longer fits beside the title. It drops whole
 * to a second row and stays right-aligned — the label keeps its width, the
 * buttons keep their shape.
 */
export const ClusterWraps: Story = {
  render: () => (
    <div className="max-w-md rounded-lg border border-border">
      <Bar />
    </div>
  ),
}

/**
 * Narrower than the cluster itself. The cluster takes the full row and its
 * own wrapping lays the controls out within it, still undeformed.
 */
export const Narrow: Story = {
  render: () => (
    <div className="max-w-60 rounded-lg border border-border">
      <Bar />
    </div>
  ),
}

/**
 * The case the Portal exists for: the bar's backdrop blur makes it a
 * containing block for hand-positioned panels, so a panel anchored to a
 * control inside must portal out. The box below clips with overflow-hidden —
 * the open panel still renders whole, on `document.body`.
 */
export const AnchoredPopover: Story = {
  render: () => (
    <div className="max-h-40 overflow-hidden rounded-lg border border-border">
      <Toolbar aria-label="Page">
        <Text size="sm" className="min-w-0 flex-1 font-medium wrap-anywhere">
          query-0142 — 12,408 rows
        </Text>
        <ToolbarCluster>
          <Popover defaultOpen>
            <PopoverTrigger asChild>
              <GhostButton size="sm">Columns</GhostButton>
            </PopoverTrigger>
            <PopoverPanel width={240}>
              <Text size="sm">Unclipped: this panel is not inside the bar above.</Text>
            </PopoverPanel>
          </Popover>
          <PrimaryButton size="sm">Run query</PrimaryButton>
        </ToolbarCluster>
      </Toolbar>
      <div className="p-4">
        <Text size="sm" tone="quiet">
          Page content the bar sticks over.
        </Text>
      </div>
    </div>
  ),
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <Toolbar aria-label="Page" className="rounded-lg border border-border">
      <Text size="sm" className="min-w-0 flex-1 font-medium wrap-anywhere">
        A bar with its own edge
      </Text>
      <ToolbarCluster className="gap-4">
        <Button size="sm">One</Button>
      </ToolbarCluster>
    </Toolbar>
  ),
}

import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { AWKWARD } from "@/test/awkward-content"
import { AppShell, AppShellMain, AppShellSidebar } from "./app-shell"
import { HStack, VStack } from "./stack"
import { H2, H3, Text } from "./text"

/**
 * Navigation left, content right. The sidebar sticks at full viewport height
 * and scrolls on its own; the main column takes the rest and never pries the
 * grid open. None of these stories pins a palette or a mode; the toolbar
 * supplies both.
 */
const meta = {
  component: AppShell,
} satisfies Meta<typeof AppShell>

export default meta

type Story = StoryObj<typeof meta>

function Nav() {
  return (
    <VStack gap={2} className="p-4">
      <Text size="sm" className="font-semibold">
        Workbench
      </Text>
      {["Overview", "Fields", "Decisions", "Notes", "History", "Settings"].map((item) => (
        <Text key={item} size="sm" tone="quiet">
          {item}
        </Text>
      ))}
      <Text size="sm" tone="quiet" className="wrap-anywhere">
        {AWKWARD.unbreakableWord}
      </Text>
    </VStack>
  )
}

function Article() {
  return (
    <VStack gap={4} className="p-6">
      <H2>{AWKWARD.longTitle}</H2>
      <Text tone="quiet">{AWKWARD.date}</Text>
      {Array.from({ length: 12 }, (_, i) => (
        <Text key={i}>
          A paragraph of body copy, repeated until the main column runs well past the viewport — the
          sidebar beside it stays pinned and scrolls on its own.
        </Text>
      ))}
      <H3>A heading above an unbreakable word</H3>
      <Text className="wrap-anywhere">{AWKWARD.unbreakableWord}</Text>
    </VStack>
  )
}

/**
 * Both columns long: scroll the page and the sidebar holds its place; scroll
 * inside the sidebar and the page stays put. The unbreakable words prove the
 * `min-w-0` floor on both contents — without it the grid blows out sideways.
 */
export const TwoColumn: Story = {
  render: () => (
    <AppShell>
      <AppShellSidebar>
        <Nav />
      </AppShellSidebar>
      <AppShellMain>
        <Article />
      </AppShellMain>
    </AppShell>
  ),
}

/**
 * The first collapse: a 448px container around the shell, under the 860px the
 * grid collapses at. One column, the sidebar static and scrolling with the
 * page. The query reads this container, not the viewport — resize the canvas
 * and this story does not move.
 */
export const Narrow: Story = {
  render: () => (
    <div className="@container max-w-md border border-border">
      <AppShell>
        <AppShellSidebar>
          <Nav />
        </AppShellSidebar>
        <AppShellMain>
          <Article />
        </AppShellMain>
      </AppShell>
    </div>
  ),
}

/**
 * The second collapse: no sidebar, so one column at every width — fusebox's
 * explore mode, reached by leaving the piece out rather than switching it off.
 * The main column still holds the full width instead of shrinking into the
 * sidebar's `auto` track.
 */
export const WithoutSidebar: Story = {
  render: () => (
    <AppShell>
      <AppShellMain>
        <Article />
      </AppShellMain>
    </AppShell>
  ),
}

/** Every part bends from outside — Rule 6. */
export const Overridden: Story = {
  render: () => (
    <AppShell className="gap-2">
      <AppShellSidebar className="p-4">
        <HStack gap={2}>
          <Text size="sm" className="font-semibold">
            A sidebar with its own padding
          </Text>
        </HStack>
      </AppShellSidebar>
      <AppShellMain className="p-6">
        <Text size="sm" tone="quiet">
          The shell owns no padding, so this page pads itself.
        </Text>
      </AppShellMain>
    </AppShell>
  ),
}

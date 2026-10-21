import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { EmptyState } from "./empty-state"
import { GroupedList, type GroupedListGroup } from "./grouped-list"
import { Text } from "./text"
import { VStack } from "./stack"

/**
 * A search head over grouped rows. Type to filter — only the filtering waits
 * for the typing to stop, the field itself never does. Arrow down from the
 * field walks into the rows; arrow up from the first row walks back out.
 *
 * No story pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  component: GroupedList,
  // Defaults every story starts from; each one below renders its own stateful
  // `Bar` instead, which is what a real page does too.
  args: {
    groups: [],
    query: "",
    onQueryChange: () => {},
    getSearchText: () => "",
    renderItem: () => null,
  },
  decorators: [
    (Story) => (
      <div className="bg-page max-w-md p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupedList<Field>>

export default meta

type Story = StoryObj<typeof meta>

/** The ordinary case. Type in the field — "name col" is the one to try. */
export const Defaults: Story = {
  render: () => <Bar groups={GROUPS} />,
}

/**
 * Out-of-order, multi-token matching. The query reads "name col" and the row
 * reads "col name" — a single-substring filter needs the terms adjacent and in
 * order, and would show nothing. Every token matching somewhere is enough.
 */
export const OutOfOrderSearch: Story = {
  render: () => <Bar groups={GROUPS} initialQuery="name col" />,
}

/** Placeholder rows, and the search head still above them. */
export const Loading: Story = {
  render: () => <Bar groups={GROUPS} loading />,
}

/** Nothing matches, so the groups are gone and the empty state stands in. */
export const NoResults: Story = {
  render: () => <Bar groups={GROUPS} initialQuery="zzz" />,
}

/**
 * Two hundred and forty rows across six groups, all rendered — there is no
 * virtualization here. That holds to a few hundred simple rows; past that,
 * reach for a virtualized list instead of growing this one.
 */
export const LongList: Story = {
  render: () => <Bar groups={MANY} />,
}

/**
 * The ring on a row, forced. `focus-visible`, never `focus`: asking for
 * `focus` shows nothing, and the natural wrong fix puts a ring on every mouse
 * click.
 */
export const KeyboardFocus: Story = {
  render: () => (
    <div className="state-focus">
      <Bar groups={GROUPS} initialQuery="col" />
    </div>
  ),
  parameters: {
    pseudo: { focusVisible: [".state-focus li[data-slot=list-item]:first-child"] },
  },
}

/** Every part bends from outside — Rule 6, and each part has a data-slot. */
export const Overridden: Story = {
  render: () => (
    <Bar
      groups={GROUPS}
      className="[&_[data-slot=grouped-list-scroll]]:max-h-48 [&_[data-slot=grouped-list-heading]]:text-primary"
    />
  ),
}

function Bar({ initialQuery = "", ...props }: BarProps) {
  const [query, setQuery] = useState(initialQuery)

  return (
    <GroupedList
      query={query}
      onQueryChange={setQuery}
      getSearchText={SEARCH}
      getKey={(field) => field.name}
      empty={
        <EmptyState
          title="No fields match"
          description="Try fewer terms, in any order."
        />
      }
      renderItem={(field) => (
        <VStack gap={1}>
          <Text weight="medium">{field.name}</Text>
          <Text size="sm" tone="quiet">
            {field.kind}
          </Text>
        </VStack>
      )}
      {...props}
    />
  )
}

type BarProps = Omit<
  Parameters<typeof GroupedList<Field>>[0],
  "query" | "onQueryChange" | "getSearchText" | "getKey" | "renderItem" | "empty"
> & {
  initialQuery?: string
}

type Field = { name: string; kind: string }

// Hoisted, as the component asks: written inline it would be a new function
// every render and the memo would refilter every time.
const SEARCH = (field: Field) => `${field.name} ${field.kind}`

const GROUPS: readonly GroupedListGroup<Field>[] = [
  {
    title: "Dimensions",
    items: [
      { name: "column name", kind: "dimension" },
      { name: "event date", kind: "dimension" },
      { name: "region", kind: "dimension" },
    ],
  },
  {
    title: "Measures",
    items: [
      { name: "name count", kind: "measure" },
      { name: "total revenue", kind: "measure" },
    ],
  },
  {
    title: "Segments",
    items: [{ name: "by plan", kind: "segment" }],
  },
]

const MANY: readonly GroupedListGroup<Field>[] = Array.from({ length: 6 }, (_, group) => ({
  title: `Group ${group + 1}`,
  items: Array.from({ length: 40 }, (_, row) => ({
    name: `field ${group * 40 + row + 1}`,
    kind: group % 2 === 0 ? "dimension" : "measure",
  })),
}))

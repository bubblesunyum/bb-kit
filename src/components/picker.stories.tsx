import { useMemo, useState } from "react"
import type { KeyboardEvent } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Check, ChevronDown } from "lucide-react"

import { Button } from "./button"
import { GroupedList, type GroupedListGroup } from "./grouped-list"
import { Popover, PopoverPanel, PopoverTrigger } from "./popover"
import { SegmentedControl } from "./segmented-control"
import { VStack } from "./stack"
import { Span, Text } from "./text"

/**
 * A field picker, composed at this call site from `Popover`,
 * `SegmentedControl` and `GroupedList`. Not a component — Rule 2. The trigger
 * shows the selection, the panel holds the mode strip over the searchable
 * grouped rows, and every piece of state (open, mode, query, selection) lives
 * here, the way a real page would hold it.
 *
 * Selection is native buttons, one per row, not listbox/option roles:
 * `GroupedList` holds no selection and says so, so claiming `listbox` here
 * would promise a contract the list does not keep. The row buttons sit at
 * `tabIndex={-1}` to keep the list's single tab stop — arrows move DOM focus
 * between rows, Enter presses the focused row's button — while staying
 * clickable. The selected row is marked three ways at once (check, weight,
 * primary ink), the Badge standard for not carrying state by hue alone.
 *
 * No story pins a palette or a mode; the toolbar supplies both.
 */
const meta = {
  decorators: [
    (Story) => (
      <div className="bg-page min-h-72 p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

/** Closed until pressed. Pick a row and the trigger takes its name. */
export const Defaults: Story = {
  render: () => <Picker />,
}

/**
 * Open from the start, so the mode strip over the searchable rows is visible
 * without pressing anything. Try "name col" in the field — the terms match in
 * any order, across both groups.
 */
export const Open: Story = {
  render: () => <Picker initialOpen />,
}

/** Open with a row already picked, so the selected mark reads on the row. Starts
 * in the picked row's mode so the mark is visible at rest, above the fold. */
export const Selected: Story = {
  render: () => <Picker initialOpen initialSelected={GROUPS[1].items[0]} initialMode="measures" />,
}

function Picker({ initialOpen = false, initialSelected = null, initialMode = "all" }: PickerProps) {
  const [open, setOpen] = useState(initialOpen)
  const [mode, setMode] = useState(initialMode)
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Field | null>(initialSelected)

  /* The mode strip filters which groups reach the list; the list filters rows
     by the query. Neither piece knows about the other — they meet here. */
  const visibleGroups = useMemo(
    () => (mode === "all" ? GROUPS : GROUPS.filter((group) => group.key === mode)),
    [mode],
  )

  function choose(field: Field) {
    setSelected(field)
    setOpen(false)
  }

  return (
    <VStack align="start" gap={3}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost">
            {selected ? selected.name : "Pick a field"}
            <ChevronDown aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverPanel width={360}>
          <VStack gap={3}>
            <SegmentedControl
              aria-label="Field kind"
              value={mode}
              onValueChange={setMode}
              options={MODES}
            />
            <GroupedList
              groups={visibleGroups}
              query={query}
              onQueryChange={setQuery}
              getSearchText={SEARCH}
              getKey={KEY}
              onKeyDown={pressFocusedRow}
              renderItem={(field) => {
                const isSelected = field.name === selected?.name
                return (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => choose(field)}
                    className="flex w-full items-center gap-2 rounded-sm text-left"
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <Span weight={isSelected ? "medium" : "normal"} className="truncate">
                        {field.name}
                      </Span>
                      <Span size="sm" tone="quiet">
                        {field.kind}
                      </Span>
                    </span>
                    {isSelected ? (
                      <Check aria-hidden className="size-4 shrink-0 text-primary" />
                    ) : null}
                  </button>
                )
              }}
            />
          </VStack>
        </PopoverPanel>
      </Popover>
      <Text size="sm" tone="quiet">
        {selected ? `picked ${selected.name}` : "nothing picked yet"}
      </Text>
    </VStack>
  )
}

/* Enter or Space on a focused row presses its button, so the roving single
   tab stop selects as well as moves. The arrows stay with the list — this
   handler only speaks for the two keys the list does not. */
function pressFocusedRow(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Enter" && event.key !== " ") return
  const active = document.activeElement
  if (!(active instanceof HTMLLIElement)) return
  if (active.getAttribute("data-slot") !== "list-item") return
  event.preventDefault()
  active.querySelector<HTMLElement>("button")?.click()
}

type PickerProps = {
  initialOpen?: boolean
  initialSelected?: Field | null
  initialMode?: string
}

type Field = { name: string; kind: string }

// Hoisted, as the list asks: written inline they are new functions on every
// render and its memo refilters every time.
const SEARCH = (field: Field) => `${field.name} ${field.kind}`
const KEY = (field: Field) => field.name

const MODES = [
  { value: "all", label: "All" },
  { value: "dimensions", label: "Dimensions" },
  { value: "measures", label: "Measures" },
] as const

const GROUPS: readonly (GroupedListGroup<Field> & { key: string })[] = [
  {
    key: "dimensions",
    title: "Dimensions",
    items: [
      { name: "column name", kind: "dimension" },
      { name: "event date", kind: "dimension" },
      { name: "region", kind: "dimension" },
    ],
  },
  {
    key: "measures",
    title: "Measures",
    items: [
      { name: "name count", kind: "measure" },
      { name: "total revenue", kind: "measure" },
      { name: "average deal", kind: "measure" },
    ],
  },
]

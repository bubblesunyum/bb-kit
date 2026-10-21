"use client"

import * as RadioGroup from "@radix-ui/react-radio-group"
import type { ComponentProps } from "react"

import { classFor } from "@/lib/classes"
import { transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A row of options with exactly one on — the range above a chart, the mode
 * strip at the head of a picker.
 *
 * It holds nothing. `value` and `onValueChange` are the caller's, the way
 * `SearchField` keeps the text outside itself: the selection is read
 * elsewhere, so a copy inside would drift from it.
 *
 * The keyboard contract comes from the radiogroup underneath rather than the
 * paint: arrows move and select, the group is one tab stop, the rest rove.
 * The paint is the track (a muted wash with a hairline edge) and the raised
 * thumb: a surface, one shadow step, and a weight change, so the selection
 * survives someone who cannot tell the fills apart.
 */
export function SegmentedControl({
  variant = "default",
  value,
  onValueChange,
  options,
  className,
  ...props
}: SegmentedControlProps) {
  return (
    <RadioGroup.Root
      {...props}
      data-slot="segmented-control"
      value={value}
      onValueChange={onValueChange}
      orientation="horizontal"
      className={cn(TRACK, className)}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <RadioGroup.Item
            key={option.value}
            data-slot="segmented-control-item"
            value={option.value}
            /* Two spans concatenate to "Day12" in the accessible name, so the
               name is set outright whenever a count is beside the label. */
            aria-label={option.count !== undefined ? `${option.label} ${option.count}` : undefined}
            className={cn(
              ITEM,
              selected
                ? classFor(SELECTED, variant, "SegmentedControl's variant")
                : UNSELECTED,
            )}
          >
            <span data-slot="segmented-control-label" className="min-w-0 truncate">
              {option.label}
            </span>
            {option.count !== undefined ? (
              <span
                data-slot="segmented-control-count"
                /* Quiet beside an unselected label; the selected label's own
                   colour when on, because quiet fails on the inverted fill. */
                className={cn(COUNT, !selected && "text-quiet")}
              >
                {option.count}
              </span>
            ) : null}
          </RadioGroup.Item>
        )
      })}
    </RadioGroup.Root>
  )
}

/**
 * The same row with the selection inverted to ink on page. What a toolbar
 * reaches for, where the default thumb would sit flat against the bar.
 */
export function ToolbarSegmentedControl(props: FormProps) {
  return <SegmentedControl variant="toolbar" {...props} />
}

/* `defaultValue` is omitted on purpose: an uncontrolled copy of the selection
   would drift from the one the caller reads, the SearchField reason. */
type SegmentedControlProps = Omit<
  ComponentProps<typeof RadioGroup.Root>,
  "asChild" | "children" | "defaultValue" | "onValueChange" | "value"
> & {
  value: string
  onValueChange?: (next: string) => void
  options: readonly SegmentedControlOption[]
  /** `toolbar`, not `inverted` — the word for where it sits, not the effect. */
  variant?: Variant
}

type SegmentedControlOption = {
  value: string
  label: string
  count?: number
}

/** The wrappers pick the variant, so no caller can pass a second one. */
type FormProps = Omit<SegmentedControlProps, "variant">

type Variant = keyof typeof SELECTED

// 6px outer radius, 3px padding, 2px gaps — the track the thumbs sit in.
const TRACK =
  "inline-flex items-center gap-0.5 rounded-md border border-border bg-muted p-[3px]"

// 4px inner radius. The ring sits inside the thumb, so it never touches the
// track's edge; `outline-none` is absent for the Tailwind v4 reason Badge
// documents, where it would swallow the rule below it.
const ITEM =
  "inline-flex min-w-0 flex-1 items-center justify-center gap-[7px] rounded-sm px-3 py-1.5 text-sm whitespace-nowrap"
const ITEM_FOCUS =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
const ITEM_MOTION = transitionMotion("transition-[background-color,color,box-shadow] duration-120 ease-standard")

// Unselected is text only: the quiet label brightens on hover, nothing moves.
const UNSELECTED = `font-normal text-quiet hover:text-text ${ITEM_FOCUS} ${ITEM_MOTION}`

// The weight changes with the fill and the shadow, the Badge standard: fill
// alone is not a selection state to someone who cannot tell the hues apart.
const SELECTED = {
  default: `bg-card font-medium text-text shadow-xs ${ITEM_FOCUS} ${ITEM_MOTION}`,
  toolbar: `bg-text font-medium text-page shadow-xs ${ITEM_FOCUS} ${ITEM_MOTION}`,
} as const

const COUNT = "font-mono text-xs tabular-nums"

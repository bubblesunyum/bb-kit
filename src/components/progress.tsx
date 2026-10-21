import * as ProgressPrimitive from "@radix-ui/react-progress"
import type { ComponentProps } from "react"

import { animateMotion, transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * How far something has got. Determinate when given a value, indeterminate
 * when not — a wait of unknown length never claims a position on the bar.
 *
 * The percentage is worked out here from `value` and `max`, never handed in:
 * the caller says what is done and how much there is. The label row with its
 * right-aligned percentage is `HStack` + `Text` at the call site, not part of
 * this component — only the caller knows what the number is labelling.
 *
 * The fill eases between values and holds still for readers who asked for
 * reduced motion, through a CSS media query rather than a JS hook — a hook
 * would force the component into the browser and off the server-renderable
 * list.
 */
export function Progress({ value = null, max = 100, className, ...props }: ProgressProps) {
  const safeMax = isValidMax(max) ? max : 100
  const clamped = isFiniteNumber(value) ? Math.min(Math.max(value, 0), safeMax) : null

  return (
    <ProgressPrimitive.Root
      {...props}
      data-slot="progress"
      value={clamped}
      max={safeMax}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      {/* Indeterminate is the whole bar pulsing, not a segment: a still segment
          implies a position the component does not know, and a sliding one
          needs keyframes no file here may add. */}
      <ProgressPrimitive.Indicator
        data-slot="progress-fill"
        className={cn(
          "h-full rounded-full bg-primary",
          clamped === null
            ? cn("w-full", animateMotion("animate-pulse"))
            : transitionMotion("transition-[width] duration-200 ease-standard"),
        )}
        style={clamped === null ? undefined : { width: `${(clamped / safeMax) * 100}%` }}
      />
    </ProgressPrimitive.Root>
  )
}

function isValidMax(value: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

type ProgressProps = Omit<ComponentProps<typeof ProgressPrimitive.Root>, "children"> & {
  /** What is done. Nullish means indeterminate — the wait's length is unknown. */
  value?: number | null
  /** How much there is. Defaults to 100; anything not a positive finite number does too. */
  max?: number
}

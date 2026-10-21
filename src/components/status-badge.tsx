import type { ComponentProps } from "react"

import { classFor } from "@/lib/classes"
import { cn } from "@/lib/utils"

/**
 * A status pill: a plain `<span>`, ink on a soft tint.
 *
 * This is not `Badge`, and deliberately shares nothing with it. `Badge` is a
 * pressable `<button>` — `aria-pressed`, a focus ring, `active:scale`, a
 * disabled state — while this is read-only text with none of that. Folding the
 * two together would mean a prop that removes half of `Badge`'s behaviour,
 * which Rule 2 forbids. They do not even share geometry: `Badge` is a pill
 * whose radius is half its height, this is a 2px near-rectangle.
 */
export function StatusBadge({ tone = "quiet", className, ...props }: StatusBadgeProps) {
  return (
    <span
      {...props}
      data-slot="status-badge"
      className={cn(
        "inline-flex items-center rounded-[2px] px-1.5 py-[1.5px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        classFor(TONES, tone, "StatusBadge's tone"),
        className,
      )}
    />
  )
}

type StatusBadgeProps = ComponentProps<"span"> & {
  tone?: Tone
}

type Tone = keyof typeof TONES

// Ink on a soft tint. `quiet` is the neutral: `muted` is the neutral soft
// surface, the way the three `-soft` tints are the coloured ones. Roles, never
// colours — Rule 7.
const TONES = {
  success: "bg-success-soft text-success",
  caution: "bg-caution-soft text-caution",
  danger: "bg-danger-soft text-danger",
  quiet: "bg-muted text-quiet",
} as const

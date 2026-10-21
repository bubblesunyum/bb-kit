import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * The unread dot on a trigger: a 6px primary dot at the trigger's top-right,
 * shown when there is something to report. The caller renders it conditionally —
 * it is always visible when present — and the host trigger carries `relative`.
 *
 * The 2px ring defaults to the card role, because triggers predominantly sit
 * on cards and surfaces and the dot overlaps the trigger's glyph. Anywhere
 * else, override through `className` — `ring-page` on the page background —
 * which is Rule 6's normal channel. There is deliberately no ring-colour prop
 * or custom property for this.
 *
 * Decorative: `aria-hidden`, since the trigger itself reports the state.
 */
export function TriggerDot({ className, ...props }: TriggerDotProps) {
  return (
    <span
      {...props}
      data-slot="trigger-dot"
      aria-hidden="true"
      className={cn(
        "absolute top-1 right-1 size-1.5 rounded-full bg-primary ring-2 ring-card",
        className,
      )}
    />
  )
}

type TriggerDotProps = ComponentProps<"span">

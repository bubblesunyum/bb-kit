import { ChevronRight } from "lucide-react"
import type { ComponentProps } from "react"

import { transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A value that opens something — a picker, a menu, a panel — inline in a row
 * of text. The value plus a chevron, and the whole thing is the control.
 *
 * The hit area exceeds the text without moving it: `px-2 py-1.5` pads the box
 * while `-my-1.5 -mx-1` pulls almost the same space back out of flow, so
 * neighbours barely see the padding. The horizontal margin stops 4px short
 * of the padding on purpose: the open wash and inset ring then end where the
 * neighbouring words begin instead of painting over them. Hover and open
 * change only paint (a muted wash, an inset ring, the chevron's colour and
 * angle), never the box — surrounding layout cannot shift between rest and
 * hover. Both are unconditional, which the layout-shift test enforces: no
 * hover: or aria-expanded: variant below may touch the box. The chevron's
 * angle comes from `open`, i.e. from whether whatever this opens is open,
 * not from a direction prop: a Popover trigger and a Collapsible trigger
 * already know.
 *
 * No hooks, no measuring — server-renderable.
 *
 * Touch: the expanded hit area lands around 32x30px for a short value, above
 * the kit's 24px minimum but under the 44px touch guideline. That is the
 * accepted tradeoff for a control that lives inside dense data rows: nothing
 * here is hover-revealed (value and chevron always paint), so touch loses no
 * information, only pixels. Where a full 44px target matters, use a Button
 * instead. Fusebox's `touch-action: none` is deliberately not ported — it
 * existed because the trigger doubled as a drag handle, and the default lets
 * a swipe starting on the trigger scroll the pane.
 *
 * The rotation is a plain CSS transform transition, so reversing it mid-flight
 * simply reverses — there is no half-committed state to handle.
 */
export function InlineTrigger({ open = false, className, children, ...props }: InlineTriggerProps) {
  return (
    <button
      /* Spread first: the wiring below always wins, so a caller passing
         aria-expanded, type or data-slot cannot desync the chevron. */
      {...props}
      type="button"
      data-slot="inline-trigger"
      aria-expanded={open}
      className={cn(
        "group inline-flex items-center gap-1 rounded-md font-medium",
        /* 6px 8px of padding with matching -6px vertically and -4px
           horizontally: the clickable box grows past the text while the line
           it sits in keeps its shape. The 4px the horizontal margin leaves
           visible is the open wash's breathing room. Every half is
           unconditional — no hover: or aria-expanded: variant below may touch
           the box, which the layout-shift test enforces. */
        "px-2 py-1.5 -my-1.5 -mx-1",
        /* The wash is ghost Button's: muted over an unknown background, page
           or card, with no fill role of its own to clash. */
        "hover:bg-muted aria-expanded:bg-muted",
        /* Inset, so the ring paints inside the hit area instead of over the
           neighbouring text — the same reason the focus ring below is inset. */
        "aria-expanded:inset-ring-1 aria-expanded:inset-ring-primary",
        /* No `outline-none`: in Tailwind v4 it sets --tw-outline-style to none
           and the focus-visible utilities below inherit it, so the ring never
           draws. Inset offset keeps the ring off the neighbours, the way the
           open ring above does. */
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
        transitionMotion("transition-[background-color,box-shadow] duration-120 ease-standard"),
        /* A disabled trigger cannot be hovered — pointer-events-none is what
           stops the wash firing on it — and dims to the disabled text role. */
        "disabled:pointer-events-none disabled:text-disabled-text",
        className,
      )}
    >
      <span data-slot="inline-trigger-value" className="min-w-0">
        {children}
      </span>
      <ChevronRight
        aria-hidden
        data-slot="inline-trigger-chevron"
        className={cn(
          "size-3 shrink-0 text-quiet",
          transitionMotion("transition-transform duration-150 ease-standard"),
          "group-hover:text-primary group-aria-expanded:rotate-90 group-aria-expanded:text-primary",
          "group-disabled:text-disabled-text",
        )}
      />
    </button>
  )
}

type InlineTriggerProps = Omit<ComponentProps<"button">, "type"> & {
  /** Whether whatever this opens is currently open. Paints the inset ring and
      turns the chevron down. */
  open?: boolean
}

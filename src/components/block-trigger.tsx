import { ChevronDown } from "lucide-react"
import type { ComponentProps } from "react"

import { transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A block button that opens something — a popover, a collapsible — with a
 * label that wraps. The chevron lives in a nowrap span glued to the label
 * with a non-breaking space, so it rides at the end of the last line instead
 * of dropping alone onto the next one when that line is exactly full.
 * That wrapping behaviour is the whole point, and it is what makes this a
 * separate shape from InlineTrigger rather than a variant of it (Rule 5): a
 * different box model, a different DOM, no shared base.
 *
 * The chevron's angle derives from `open` — what the trigger opens already
 * knows whether it is open, so the trigger takes that rather than naming a
 * direction. The hover wash and focus ring are ghost Button's, and the chevron
 * keeps its 150ms transform transition. It is always a plain button: triggers
 * open things, never submit.
 */
export function BlockTrigger({ open = false, className, children, ...props }: BlockTriggerProps) {
  return (
    <button
      /* Spread first: the wiring below always wins, so a caller passing
         aria-expanded, type or data-slot cannot desync the chevron. */
      {...props}
      type="button"
      data-slot="block-trigger"
      aria-expanded={open}
      className={cn(
        /* Block, full width, left aligned: the label is one fluid inline line
           that wraps in place, and the chevron below rides inline at its end. */
        "group block w-full cursor-pointer rounded-md text-left text-sm font-semibold wrap-anywhere",
        "text-text hover:bg-muted",
        /* No `outline-none`: in Tailwind v4 it sets --tw-outline-style to none,
           which the focus-visible utilities below inherit, and the ring silently
           never draws. */
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        "disabled:pointer-events-none disabled:text-disabled-text",
        transitionMotion("transition-[background-color,color] duration-120 ease-standard"),
        className,
      )}
    >
      {children}
      <span data-slot="block-trigger-chevron-wrap" className="whitespace-nowrap">
        {"\u00A0"}
        <ChevronDown
          aria-hidden
          data-slot="block-trigger-chevron"
          className={cn(
            /* `inline` is load-bearing. As a flex item the chevron would hold its
               own column and strand itself below a wrapped label; inline, it is
               the last word of the last line. The nowrap span plus the space
               glue it to that word, so an exactly-full last line carries the
               word down with it instead of leaving the chevron alone. */
            "inline size-3 align-[-1px]",
            "text-quiet group-hover:text-primary group-disabled:text-disabled-text",
            transitionMotion("transition-[color,transform] duration-150 ease-standard"),
            open && "rotate-180",
          )}
        />
      </span>
    </button>
  )
}

type BlockTriggerProps = Omit<ComponentProps<"button">, "type"> & {
  /** Whether what this opens is currently open — rotates the chevron. */
  open?: boolean
}

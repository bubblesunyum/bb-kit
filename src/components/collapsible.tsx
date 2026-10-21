"use client"

import * as CollapsiblePrimitive from "@radix-ui/react-collapsible"
import { ChevronDown } from "lucide-react"
import type { ComponentProps } from "react"

import { animateMotion, transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A section the reader opens and closes: an eyebrow trigger beside a region
 * that grows and collapses with it.
 *
 * On Radix, which brings the parts hand-writing would have to rediscover:
 * measuring the content so the height animates rather than jumps, keeping it
 * mounted through the closing animation so it collapses instead of vanishing,
 * and the trigger's `aria-expanded` with `aria-controls` onto the region.
 *
 * Browser-only, like `SearchField`. It owns open state and a height
 * animation, neither of which has a server render worth having. The
 * `"use client"` lives on this file, per piece, not on a barrel above it.
 *
 * Uncontrolled by default: `defaultOpen` sets the first render and the
 * trigger owns it after that. Pass `open` with `onOpenChange` for controlled
 * use — a section another control also closes, for example. There is
 * deliberately no SearchField-style strictly-controlled rule: no part of the
 * trigger reads a state the caller would have to mirror back.
 */
export function Collapsible({ className, ...props }: CollapsibleProps) {
  return <CollapsiblePrimitive.Root {...props} data-slot="collapsible" className={cn(className)} />
}

/**
 * The eyebrow: a small label with a chevron that turns 180 degrees as the
 * section opens. That pairing is the trigger itself, not a component of its
 * own — porting it separately would invite a trigger without a section, or a
 * section without its label, and Rule 2 builds the section from these pieces
 * instead.
 *
 * Bring only the label. The chevron is always the last child, aria-hidden
 * because `aria-expanded` already carries the state to a screen reader.
 */
export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <CollapsiblePrimitive.Trigger
      {...props}
      data-slot="collapsible-trigger"
      /* No `outline-none`: in Tailwind v4 it sets --tw-outline-style to none,
         which the focus-visible rules below inherit, and the ring never draws. */
      className={cn(TRIGGER, TRIGGER_FEEDBACK, TRIGGER_RING, TRIGGER_CHEVRON, className)}
    >
      {children}
      <ChevronDown aria-hidden data-slot="collapsible-trigger-chevron" />
    </CollapsiblePrimitive.Trigger>
  )
}

/**
 * The region the trigger opens. Height animates over the kit's normal 200ms;
 * readers who asked for reduced motion get the state change with no animation
 * at all, through `motion-reduce:animate-none` rather than a JS media query —
 * a hook would force the section into the browser.
 *
 * Toggling twice quickly restarts the animation in the new direction from its
 * edge rather than reversing smoothly from mid-flight: keyframes restart at
 * 0 or full height, so a close-then-open snaps shut before growing again.
 * The snap is over in one normal duration, the content stays mounted
 * throughout, and `aria-expanded` always matches the last toggle.
 */
export function CollapsibleContent({ className, children, ...props }: CollapsibleContentProps) {
  return (
    <CollapsiblePrimitive.Content
      {...props}
      data-slot="collapsible-content"
      className={cn(CONTENT, className)}
    >
      {children}
    </CollapsiblePrimitive.Content>
  )
}

type CollapsibleProps = ComponentProps<typeof CollapsiblePrimitive.Root>
type CollapsibleTriggerProps = ComponentProps<typeof CollapsiblePrimitive.Trigger>
type CollapsibleContentProps = ComponentProps<typeof CollapsiblePrimitive.Content>

/* The eyebrow shape: inline-flex with a 4px gap and room to breathe sideways
   but not downwards — `px-2 -ms-2` widens the hit area past the text without
   shifting the surrounding layout, the way the negative margin in the source
   shape did. Quiet at rest, text while open or hovered, so the state reads
   without hue; the label treatment is the kit's own small-caps idiom. */
const TRIGGER =
  "inline-flex min-w-0 items-center gap-1 rounded-md px-2 -ms-2 text-xs font-semibold tracking-[0.08em] text-quiet uppercase"
const TRIGGER_FEEDBACK = cn(
  "hover:bg-muted hover:text-text data-[state=open]:text-text",
  transitionMotion("transition-[background-color,color] duration-120 ease-standard"),
)
const TRIGGER_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:pointer-events-none disabled:text-disabled-text"
/* The chevron is fixed at 12px rather than sized in em: it marks the control,
   not the label, so it stays put while the label treatment changes. */
const TRIGGER_CHEVRON = cn(
  "[&_svg]:size-3 [&_svg]:shrink-0 data-[state=open]:[&_svg]:rotate-180",
  transitionMotion("[&_svg]:transition-transform [&_svg]:duration-120 [&_svg]:ease-standard", "[&_svg]:"),
)

/* overflow-hidden clips the region while it grows; the two keyframes come
   from tw-animate-css and read the height Radix measures onto
   --radix-collapsible-content-height, which is also what keeps the region
   mounted through the closing animation. duration-200 retunes the keyframes'
   own default to the kit's normal duration. */
const CONTENT = cn(
  "overflow-hidden",
  animateMotion(
    "data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up duration-200 ease-standard",
  ),
)

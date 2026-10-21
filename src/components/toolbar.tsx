"use client"

import * as ToolbarPrimitive from "@radix-ui/react-toolbar"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * The sticky bar at the head of a page: a title on the left, a
 * `ToolbarCluster` on the right, translucent so the page shows through while
 * it scrolls underneath.
 *
 * On Radix, which brings the `toolbar` role with its orientation and the
 * keyboard contract underneath rather than the paint. Browser-only, like
 * `Popover`: the roving tabindex is interaction state, so there is no server
 * render worth having. The `"use client"` lives on this file, per piece, not
 * on a barrel above it.
 *
 * The translucency is an opacity modifier on the page role, not a color
 * function call: Rule 7's test rejects the literal, and the modifier compiles
 * to the same 92% mix. The 10px backdrop blur makes this a containing block
 * for `position: fixed` descendants, so any floating surface anchored to a
 * control inside must portal out — `PopoverPanel` does, and the anchored
 * story proves it. Never place a hand-positioned panel in here.
 */
export function Toolbar({ className, ...props }: ToolbarProps) {
  return (
    <ToolbarPrimitive.Root {...props} data-slot="toolbar" className={cn(BAR, className)} />
  )
}

/**
 * The right-hand group: actions and status that belong together. `ml-auto`
 * pushes it right on a shared row and keeps it right-aligned when it drops to
 * its own row; `shrink-0` is the portable insight, the `flex: 0 0 auto` that
 * stops the bar squeezing the group below its content — without it the label
 * truncates and the icons tighten individually instead of the group wrapping
 * whole.
 *
 * `max-w-full` caps the group at the line once it is alone on a row, so its
 * own `flex-wrap` wraps the controls within instead of spilling sideways.
 * Controls with long words still need `wrap-anywhere` themselves — `Button`
 * already carries it, plain-text controls need it added — or an unbreakable
 * word sets a minimum width no wrapping can shrink.
 */
export function ToolbarCluster({ className, ...props }: ToolbarClusterProps) {
  return <div {...props} data-slot="toolbar-cluster" className={cn(CLUSTER, className)} />
}

type ToolbarProps = ComponentProps<typeof ToolbarPrimitive.Root>
type ToolbarClusterProps = ComponentProps<"div">

/* Sticky chrome on the layer scale's bottom step, below every floating
   surface. `flex-wrap` is what lets the cluster drop whole: lines break
   before items shrink, so the group moves as one piece. */
const BAR =
  "sticky top-0 z-sticky flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-page/92 px-4 py-2 backdrop-blur-[10px]"

const CLUSTER = "ml-auto flex max-w-full flex-wrap items-center gap-2 shrink-0"

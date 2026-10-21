"use client"

import type { Placement } from "@floating-ui/react-dom"
import { useEffect, useState, type ComponentProps, type CSSProperties } from "react"
import { createPortal } from "react-dom"

import { useAnchoredPosition } from "@/hooks/use-anchored-position"
import { cn } from "@/lib/utils"

/**
 * The floating box a thread and a composer live in, pinned to an anchor.
 * `useAnchoredPosition` does the pinning — `flip` picks the side with room,
 * `shift` keeps it off the viewport edges, and `autoUpdate` re-pins on scroll
 * and resize, so the panel glues to its anchor rather than detaching. `hide`
 * reports when the anchor has scrolled fully out of sight, and while it is
 * out the panel hides instead of re-pinning to a point at nothing — it
 * returns with the anchor, still open.
 *
 * Hand-rolled on purpose rather than a `PopoverPanel`: a popover is a
 * trigger-owned panel — focus moves in, Escape and outside-press close it —
 * while this panel is anchored to an element that is not a trigger and opens
 * on the caller's terms. The kit's primitive for that shape is
 * `useAnchoredPosition`, the `useFloating` wrapper, composed here with a
 * portal and the mounted/positioned/hidden guards below.
 *
 * Browser-only: positioning reads layout through `autoUpdate`, so there is
 * nothing meaningful to render on the server before the elements exist. Until
 * the first position lands the panel stays hidden rather than flashing at the
 * viewport origin.
 *
 * Always portalled onto `document.body`, like `PopoverPanel`: a panel hanging
 * off something inside a scrolling pane — or under a `backdrop-filter`
 * ancestor, which becomes a containing block for hand-placed panels — would
 * otherwise clip or trap. The panel is `z-floating` from the layer scale.
 *
 * It takes children, not messages: a thread plus a composer, composed at the
 * call site in the order they should read and tab. Open state stays with the
 * caller too — render the panel when it should show, unmount it when not.
 */
export function ChatPanel({
  anchor,
  placement = "bottom",
  className,
  style,
  children,
  ...props
}: ChatPanelProps) {
  const { refs, floatingStyles, isPositioned, middlewareData } = useAnchoredPosition({
    placement,
  })
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    refs.setReference(anchor)
  }, [anchor, refs])

  if (!mounted) return null

  /* While the anchor is scrolled out of sight the panel hides rather than
     pointing at nothing. The caller's style still spreads last. */
  const referenceHidden = middlewareData.hide?.referenceHidden ?? false
  const visibility = isPositioned && !referenceHidden ? undefined : "hidden"

  return createPortal(
    <div
      {...props}
      ref={refs.setFloating}
      data-slot="chat-panel"
      className={cn(
        "z-floating flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 rounded-lg border border-border bg-card p-4 text-text shadow-md",
        className,
      )}
      /* The caller's style spreads last, so a caller that sets its own
         position wins over the anchor — Rule 6's channel, not a new prop. */
      style={{ ...floatingStyles, visibility, ...style }}
    >
      {children}
    </div>,
    document.body,
  )
}

type ChatPanelProps = Omit<ComponentProps<"div">, "style"> & {
  /** The element the panel pins to. Re-pinned while open, across scroll and resize. */
  anchor: HTMLElement | null
  /** The preferred side. `flip` moves it when that side has no room. */
  placement?: Placement
  style?: CSSProperties
}

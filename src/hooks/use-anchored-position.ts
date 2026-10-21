"use client"

import {
  autoUpdate,
  flip,
  hide,
  offset,
  shift,
  useFloating,
  type Placement,
} from "@floating-ui/react-dom"

/**
 * Anchor a floating element to an anchor element, for things that are not
 * popovers. Popovers use Radix, which positions itself; this is for the rest —
 * a tooltip-like hint, a caret on a canvas, anything hand-placed.
 *
 * Browser-only: positioning reads layout through `autoUpdate`, so there is
 * nothing meaningful to render on the server before the elements exist.
 *
 * Not hand-written arithmetic: `flip` picks the side with room when the
 * preferred side does not fit, `shift` with 8px padding keeps the panel off
 * the viewport edges, `offset` holds the kit's 6px gap off the anchor, `hide`
 * reports when the anchor has scrolled out of sight, and `autoUpdate`
 * repositions on scroll and resize.
 */
export function useAnchoredPosition({
  placement = "bottom",
  gap = 6,
  padding = 8,
}: AnchoredPositionOptions = {}) {
  return useFloating({
    placement,
    middleware: [offset(gap), flip(), shift({ padding }), hide()],
    whileElementsMounted: autoUpdate,
  })
}

export type AnchoredPositionOptions = {
  /** The preferred side. `flip` moves it when that side has no room. */
  placement?: Placement
  /** The gap between anchor and panel, in pixels. The kit's gap is 6. */
  gap?: number
  /** How close to the viewport edge the panel may shift, in pixels. */
  padding?: number
}

export type AnchoredPosition = ReturnType<typeof useAnchoredPosition>

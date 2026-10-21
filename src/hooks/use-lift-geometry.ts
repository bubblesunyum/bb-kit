"use client"

import { useLayoutEffect, useState } from "react"
import type { RefObject } from "react"

/**
 * The trigger's box, while a scrim popover is open. It measures on open and
 * re-measures on scroll and resize, so the lifted copy tracks its in-place
 * original.
 *
 * It reads the anchor's element children, never the anchor itself: the anchor
 * is `display: contents`, which contributes no box, and in Chromium such an
 * element reports a zero rect — measuring it would park the lift as a clipped
 * sliver at the viewport corner instead of over the trigger. The children are
 * the real trigger element, so their union is the trigger's box exactly.
 */
export function useLiftGeometry(
  anchor: RefObject<HTMLElement | null>,
  open: boolean,
): LiftGeometry | null {
  const [geometry, setGeometry] = useState<LiftGeometry | null>(null)

  useLayoutEffect(() => {
    if (!open) return
    const node = anchor.current
    if (!node) return
    const measure = () => {
      setGeometry(unionOf(node))
    }
    measure()
    window.addEventListener("scroll", measure, { capture: true, passive: true })
    window.addEventListener("resize", measure)
    return () => {
      window.removeEventListener("scroll", measure, { capture: true })
      window.removeEventListener("resize", measure)
    }
  }, [anchor, open])

  return geometry
}

/** The union of the anchor's element children's boxes — the trigger's own box. */
function unionOf(node: HTMLElement): LiftGeometry {
  const boxes = [...node.children].map((child) => child.getBoundingClientRect())
  if (boxes.length === 0) {
    const box = node.getBoundingClientRect()
    return { top: box.top, left: box.left, width: box.width, height: box.height }
  }
  return {
    top: Math.min(...boxes.map((box) => box.top)),
    left: Math.min(...boxes.map((box) => box.left)),
    width: Math.max(...boxes.map((box) => box.right)) - Math.min(...boxes.map((box) => box.left)),
    height:
      Math.max(...boxes.map((box) => box.bottom)) - Math.min(...boxes.map((box) => box.top)),
  }
}

export type LiftGeometry = {
  top: number
  left: number
  width: number
  height: number
}

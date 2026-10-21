"use client"

import * as PopoverPrimitive from "@radix-ui/react-popover"
import { cloneElement, useRef, useState } from "react"
import type { ComponentProps, CSSProperties, ReactElement, ReactNode, SyntheticEvent } from "react"

import { useLiftGeometry } from "@/hooks/use-lift-geometry"
import type { LiftGeometry } from "@/hooks/use-lift-geometry"
import { cn } from "@/lib/utils"
import { Popover, PopoverTrigger } from "./popover"

/**
 * A popover that opens over a scrim, with its trigger lifted above the dim.
 * Trigger and panel read as one piece instead of the trigger sitting dimmed
 * underneath — the fusebox idea, rebuilt rather than ported. Fusebox cloned
 * the DOM node onto `document.body` at a fixed rect; here the one `trigger`
 * element renders twice from the one open state: in place, and — while open —
 * lifted in a portal.
 *
 * What Radix brings, so nothing here reimplements it: portalling out of
 * clipping and `backdrop-filter` containing-block ancestors, Escape,
 * click-outside with correct pointer-down/up semantics, focus into the panel
 * and back to the in-place trigger on close, and the `aria-expanded` wiring.
 * The scrim needs no click handler of its own: a press on it is an outside
 * press, which Radix already closes on.
 *
 * Uncontrolled by default: open it and it manages itself. Pass `open` with
 * `onOpenChange` for controlled use, `defaultOpen` for a panel that starts
 * open. The state resolves once here and travels into the inner `Popover`
 * controlled, so the scrim, the lift and the `inert` switch below can never
 * disagree about whether the panel is open.
 *
 * Browser-only, like `PopoverPanel`'s positioning. The lift's geometry comes
 * from `useLiftGeometry`, which reads `getBoundingClientRect` in a layout
 * effect, so there is no server render worth having. The `"use client"` lives
 * on this file, per piece, not on a barrel above it.
 *
 * The panel stays `PopoverPanel` as-is — `z-floating`, the top of the layer
 * scale in `src/tokens/layers.css`. The new paint is the scrim (`bg-scrim`,
 * the scrim role, at `z-scrim`) and the lift (at `z-trigger`, between scrim
 * and panel).
 *
 * No animation on either: the lift must sit pixel-exact on its first frame,
 * and the scrim is a switch — the panel's own transition carries the
 * orientation. Reversing mid-flight has no half-state to handle: a scroll or
 * resize re-measures, a rapid toggle just re-measures, nothing is in flight.
 */
export function PopoverScrim({
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
  ...rootProps
}: PopoverScrimProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? false)
  const resolvedOpen = open ?? innerOpen
  const anchorRef = useRef<HTMLSpanElement>(null)
  const lift = useLiftGeometry(anchorRef, resolvedOpen)

  const requestOpenChange = (value: boolean) => {
    if (open === undefined) setInnerOpen(value)
    onOpenChange?.(value)
  }

  return (
    <Popover open={resolvedOpen} onOpenChange={requestOpenChange} {...rootProps}>
      {/* `contents` contributes no box, so the in-flow layout is exactly the
          trigger's own; the geometry hook measures the trigger element inside,
          never this wrapper — a `display: contents` box reports a zero rect in
          Chromium. `inert` while open leaves one tab stop and one accessible
          node — the lift — instead of two identical buttons. It lifts on close
          in the same commit as `open` flips, well before Radix returns focus,
          so the focus-back target is never inert when focus lands on it. */}
      <span
        ref={anchorRef}
        inert={resolvedOpen}
        data-slot="popover-scrim-anchor"
        className="contents"
      >
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      </span>
      {resolvedOpen && (
        <PopoverPrimitive.Portal>
          {/* One child: Portal slots through a single element. `contents`
              contributes no box, so the scrim and the lift lay out exactly as
              if they were direct children. */}
          <div data-slot="popover-scrim-layer" className="contents">
            <div
              aria-hidden="true"
              data-slot="popover-scrim"
              className={cn("fixed inset-0 z-scrim bg-scrim", className)}
            />
            {lift && (
              <LiftedTrigger
                trigger={trigger}
                geometry={lift}
                onRequestClose={() => requestOpenChange(false)}
              />
            )}
          </div>
        </PopoverPrimitive.Portal>
      )}
      {children}
    </Popover>
  )
}

/**
 * The `trigger` rendered a second time, fixed over its own measured box. The
 * same element type with the same props, so the same handlers fire and the
 * same paint shows — plus the open wiring, which always wins the way
 * `PopoverTrigger`'s does.
 */
function LiftedTrigger({
  trigger,
  geometry,
  onRequestClose,
}: {
  /* `any`, the way Radix's own Slot is duck-typed: any single element slots
     in, and only its `onClick`, `className` and `style` are read. */
  trigger: ReactElement<any>
  geometry: LiftGeometry
  onRequestClose: () => void
}) {
  const { onClick, className, style } = trigger.props as {
    onClick?: (event: SyntheticEvent) => void
    className?: string
    style?: CSSProperties
  }
  return cloneElement(trigger, {
    "aria-expanded": true,
    "data-state": "open",
    "data-slot": "popover-scrim-lift",
    /* Caller's classes last, the kit convention — except the two that place
       the lift, which are load-bearing and lead. */
    className: cn("fixed z-trigger", className),
    style: {
      ...style,
      position: "fixed",
      top: geometry.top,
      left: geometry.left,
      width: geometry.width,
      height: geometry.height,
      /* A fixed box keeps its margins instead of collapsing them, so any
         margin would offset the border box off the measured rect. The margin
         never contributed paint, only flow, and the lift is out of flow. */
      margin: 0,
    },
    onClick: (event: SyntheticEvent) => {
      onClick?.(event)
      if (!event.defaultPrevented) onRequestClose()
    },
  })
}

type PopoverScrimProps = Omit<ComponentProps<typeof Popover>, "children"> & {
  /** The control that opens the panel: any single element. It renders in
      place, and while open a second copy renders lifted above the scrim with
      the same props — the same handlers fire on both. A trigger whose paint
      depends on an `open` prop (like `InlineTrigger`) only learns it in
      controlled mode, where the caller holds `open` anyway. */
  trigger: ReactElement
  /** The panel, expressed directly — a `PopoverPanel`, with its own `width`
      and `side`. */
  children: ReactNode
  /** Reaches the scrim, the one new surface. The lift copies the trigger, so
      style it there. */
  className?: string
}

"use client"

import * as PopoverPrimitive from "@radix-ui/react-popover"
import type { ComponentProps, CSSProperties } from "react"

import { animateMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A panel anchored to a trigger: Radix behaviour with the kit's paint.
 *
 * What Radix brings, so nothing here reimplements it: portalling onto
 * `document.body` out of clipping and `backdrop-filter` containing-block
 * ancestors, Escape, click-outside with correct pointer-down/up semantics,
 * focus into the panel and back to the trigger on close — including when the
 * trigger unmounted while open — the `aria-expanded` wiring, collision flip
 * and shift, and `visualViewport` handling so a panel over a focused input is
 * not hidden by the iOS keyboard.
 *
 * Browser-only, like `SearchField`. Positioning reads layout, so there is no
 * server render worth having. The `"use client"` lives on this file and on
 * `use-anchored-position`, per piece, not on a barrel above them.
 *
 * Uncontrolled by default: open it and it manages itself. Pass `open` with
 * `onOpenChange` for controlled use — a toolbar button that also closes on an
 * outside action, for example — and `defaultOpen` for a panel that starts
 * open. There is deliberately no `modal` default change: panels are
 * non-modal, and the scrim that modal-like panels open over is bbk-ef3's.
 *
 * The panel is `z-floating` from the layer scale in `src/tokens/layers.css`:
 * above sticky chrome, above the scrim, above the lifted trigger.
 */
export function Popover(props: PopoverProps) {
  return <PopoverPrimitive.Root {...props} />
}

/**
 * The thing the reader presses. A real `<button>` unless `asChild` makes it
 * the child — pass a kit `Button` through and the trigger looks like one.
 */
export function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <PopoverPrimitive.Trigger
      {...props}
      data-slot="popover-trigger"
      /* No `outline-none`: in Tailwind v4 it sets --tw-outline-style to none,
         which the focus-visible rules below inherit, and the ring never draws. */
      className={cn(
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        className,
      )}
    />
  )
}

/**
 * The floating box. Always portalled — never `position: fixed` by hand, which
 * a `backdrop-filter` ancestor would trap — with the width clamped to
 * `min(Npx, 100vw - 32px)` so a wide panel never forces a sideways scroll.
 *
 * The panel takes focus when it opens and matches `:focus-visible` there, so
 * without a kit ring it would show the browser's default blue outline. It
 * carries the same `focus-visible:` ring as the triggers instead.
 */
export function PopoverPanel({
  width = 320,
  sideOffset = 6,
  collisionPadding = 8,
  className,
  style,
  ...props
}: PopoverPanelProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        {...props}
        data-slot="popover-panel"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-floating w-[min(var(--popover-width),calc(100vw-2rem))] rounded-lg border border-border bg-card p-4 text-text shadow-md",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
          animateMotion(
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 duration-120 ease-standard",
          ),
          "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
          className,
        )}
        /* The caller's style spreads after the width variable, so a caller
           that sets its own --popover-width wins over the `width` prop. */
        style={{ "--popover-width": `${width}px`, ...style } as CSSProperties}
      />
    </PopoverPrimitive.Portal>
  )
}

type PopoverProps = ComponentProps<typeof PopoverPrimitive.Root>
type PopoverTriggerProps = ComponentProps<typeof PopoverPrimitive.Trigger>

type PopoverPanelProps = Omit<ComponentProps<typeof PopoverPrimitive.Content>, "style"> & {
  /** The panel width in pixels before the viewport clamp. The default fits a
      short menu; pass more for a panel with real content. */
  width?: number
  style?: CSSProperties & { "--popover-width"?: string }
}

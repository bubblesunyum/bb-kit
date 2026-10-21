"use client"

import { useComposedRefs } from "@radix-ui/react-compose-refs"
import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from "react"

import { transitionMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * An input that grows out of nothing beside its trigger and shrinks back to
 * it: collapsed it is zero wide with no border or padding, so it occupies
 * nothing and the trigger sits alone; open it animates width, padding and
 * opacity together to a target width.
 *
 * The trigger is the caller's — a toggle button, a focus handler, whatever
 * opens it — and the animation is the component's. `open`, `defaultOpen` and
 * `onOpenChange` are the whole contract between them, Collapsible-style:
 * uncontrolled by default, controlled when another control also closes it.
 * There is deliberately no SearchField-style strictly-controlled rule, because
 * no part of the field reads text the caller would have to mirror back.
 *
 * Explicitly not Reveal: Reveal is an element arriving from nothing and
 * growing into its natural size, while this is a control resizing itself and
 * holding its position. The width animates deliberately — occupying zero
 * space when collapsed is a layout fact, so anything preserving it animates
 * layout; scaleX would distort the text and holding it full-width behind a
 * clip defeats the purpose. Keep it to one element in a short row and do not
 * animate siblings in the same frame.
 *
 * The focus contract, since an invisible field must never catch a keyboard:
 * collapsed the input is `inert` with `tabIndex={-1}` and `aria-hidden`, so
 * tabbing skips it and so does a screen reader. `inert` lifts the moment
 * opening starts, so a fast keyboard user can tab in mid-animation. Opening
 * moves focus into the input, so the trigger's click lands the reader ready
 * to type; already focused is a no-op. Escape asks to close through
 * `onOpenChange`, and closing while focused blurs first, so focus never
 * strands inside an inert subtree — it falls back to the body. The return
 * trip is the caller's: the trigger is yours, so focus it in the same handler
 * that closes, the way the toggling story does.
 *
 * Interruption needs no handling beyond the shape of the transition: width,
 * padding, border-width and opacity share one 200ms ease-standard transition,
 * so toggling twice quickly reverses from the current values with nothing to
 * strand out of phase. Readers who asked for reduced motion get the state
 * change with no animation, through the `transitionMotion` motion primitive
 * (`lib/motion`) rather than a JS hook — a hook would force the field into
 * the browser.
 *
 * The open width is `min(17.5rem, 100cqw)`: 280px, capped at the container,
 * so put `@container` on the row or toolbar around it and a narrow container
 * shrinks the field instead of overflowing. Never a viewport read — the
 * toolbar is not the viewport. Width is the component's state, not paint, so
 * size the box's height and rounding through `className` and leave width
 * alone; a width class there would win over the collapsed zero too.
 *
 * Browser-only, like `SearchField`. It owns open state and a transition,
 * neither of which has a server render worth having.
 */
export function ExpandingInput({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  placeholder,
  className,
  onKeyDown,
  ref: callerRef,
  ...props
}: ExpandingInputProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = controlledOpen ?? uncontrolledOpen
  const input = useRef<HTMLInputElement>(null)
  const ref = useComposedRefs(input, callerRef)
  const wasOpen = useRef(open)

  /* Opening moves focus in; closing while focused blurs first. Skipped on
     mount, so an initially open field never steals focus on page load. */
  useEffect(() => {
    const was = wasOpen.current
    wasOpen.current = open
    if (was === open) return
    if (open) input.current?.focus({ preventScroll: true })
    else if (document.activeElement === input.current) input.current?.blur()
  }, [open])

  return (
    <input
      data-slot="expanding-input"
      /* The field carries no visible label, so without this it reaches a
         screen reader as an unnamed edit box. A caller passing its own
         aria-label or aria-labelledby still wins, because the rest spread —
         which carries it — is last. */
      aria-label={placeholder}
      {...props}
      ref={ref}
      placeholder={placeholder}
      /* Owned by the open state, never the caller: these three are what keep
         a zero-width field out of the tab order and the access tree. */
      inert={!open}
      tabIndex={open ? undefined : -1}
      aria-hidden={open ? undefined : true}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event)
        if (event.key === "Escape" && open && !event.defaultPrevented) {
          if (controlledOpen === undefined) setUncontrolledOpen(false)
          onOpenChange?.(false)
          if (document.activeElement === input.current) input.current?.blur()
        }
      }}
      className={cn(BASE, open ? OPEN : CLOSED, className)}
    />
  )
}

type ExpandingInputProps = Omit<ComponentProps<"input">, "tabIndex" | "aria-hidden" | "inert"> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

/* h-10 with text-base matches SearchField's medium, so the two line up in a
   row. Transparent for the same reason its field is: there is no input
   background role, and a field has to sit correctly on the page and inside a
   card without being told which it is. Rounding, ring and height bend from
   outside through className — Rule 6 — because none of them is state. */
const BASE =
  "h-10 min-w-0 shrink-0 rounded-lg bg-transparent text-base text-text placeholder:text-quiet disabled:text-disabled-text disabled:placeholder:text-disabled-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"

/* One shared transition over everything that moves, at the kit's normal
   duration: a single timing is what makes mid-flight toggles reverse cleanly
   instead of stranding width and opacity out of phase. */
const MOTION = transitionMotion(
  "transition-[width,padding,border-width,opacity] duration-200 ease-standard",
)

/* The target width, capped at the container so a narrow row shrinks the field
   instead of overflowing it. cqw without a container ancestor falls back to
   viewport-relative units, which is still a CSS answer, never a JS read. */
const OPEN = `${MOTION} w-[min(17.5rem,100cqw)] border border-input-border px-3 opacity-100`

/* Zero wide, no border, no padding: occupies nothing, and with opacity-0 and
   the inert/tabIndex/aria-hidden above, neither pointer nor keyboard nor
   screen reader can reach it. */
const CLOSED = `${MOTION} w-0 border-0 border-input-border px-0 opacity-0`

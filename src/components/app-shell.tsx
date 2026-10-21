import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * The two-column shell: navigation on the left, content on the right. Ported
 * from fusebox's `.app` / `.side` / `.rightcol`, with two deliberate changes
 * noted below.
 *
 * The collapse reads the shell's own width through a container query at
 * fusebox's 860px, never the screen in JS — but a container query only
 * matches when an ancestor sets `container-type` (e.g. `@container` on
 * whatever constrains the shell). A viewport `max-[860px]:` fallback carries
 * the same declarations, so a default full-page shell with no container
 * ancestor still collapses at narrow viewports. A second, state-shaped
 * collapse comes free with composition: leave out `AppShellSidebar` and the
 * grid drops to one column, fusebox's explore mode, with no flag to switch a
 * part off.
 *
 * No padding anywhere here. A shell is not always full-bleed prose, and a
 * default half the callers undo is the wrong default — the caller pads.
 */
export function AppShell({ className, ...props }: AppShellProps) {
  return <div {...props} data-slot="app-shell" className={cn(SHELL, className)} />
}

/**
 * The left pane: sticky at full viewport height, scrolling on its own. From
 * fusebox's `.side`, which pins its children against shrinking too.
 *
 * `overscroll-behavior: contain` is a deliberate addition, not a port — in
 * fusebox it sits on the inner panes, never on this scroller. It keeps a
 * scrolled-to-the-end sidebar from handing the gesture to the page behind it.
 */
export function AppShellSidebar({ className, ...props }: AppShellSidebarProps) {
  return <div {...props} data-slot="app-shell-sidebar" className={cn(SIDEBAR, className)} />
}

/**
 * The right column. Its whole job is `min-w-0`: without it an unbreakable
 * word or a wide table pries the grid open. Fusebox puts the floor on the
 * contents, never on the grid — the second track's `minmax(0, 1fr)` already
 * does that job.
 */
export function AppShellMain({ className, ...props }: AppShellMainProps) {
  return <div {...props} data-slot="app-shell-main" className={cn(MAIN, className)} />
}

type AppShellProps = ComponentProps<"div">

type AppShellSidebarProps = ComponentProps<"div">

type AppShellMainProps = ComponentProps<"div">

/* Two tracks, `auto minmax(0, 1fr)`: the sidebar takes what it needs, the
   main takes the rest and, through minmax, never more. Single column twice
   over: under 860px of shell width, and whenever no sidebar is rendered —
   `:not(:has(...))` because omitting the piece is the compositional way to
   hide it, and a single child would otherwise land in the `auto` track and
   size to its content. Both single-column rules agree where they overlap, so
   their specificity never has to. The 860px collapse pairs the container
   query with a viewport fallback carrying the same declaration: the query
   only matches inside a `container-type` ancestor, so without one only the
   fallback collapses the shell. */
const SHELL =
  "relative grid items-start gap-6 grid-cols-[auto_minmax(0,1fr)] @max-[860px]:grid-cols-[minmax(0,1fr)] max-[860px]:grid-cols-[minmax(0,1fr)] not-has-[>[data-slot=app-shell-sidebar]]:grid-cols-[minmax(0,1fr)]"

/* The doubled height is a fallback in that order, not a duplicate: `100vh`
   for browsers without dynamic viewport units, `100dvh` where supported. A
   stacked `h-[100vh] h-[100dvh]` would leave the winner to utility sort order,
   so the override sits behind `@supports` and the order is explicit. Narrow
   rules come last in the cascade — viewport `max-[860px]:` and container
   `@max-[860px]:` both emit after the `@supports` rule — so `h-auto` still
   beats `100dvh` when both match. */
const SIDEBAR =
  "sticky top-0 h-[100vh] supports-[height:100dvh]:h-[100dvh] overflow-y-auto overscroll-contain min-w-0 flex flex-col [&>*]:flex-none @max-[860px]:static @max-[860px]:h-auto @max-[860px]:overflow-visible max-[860px]:static max-[860px]:h-auto max-[860px]:overflow-visible"

const MAIN = "min-w-0"

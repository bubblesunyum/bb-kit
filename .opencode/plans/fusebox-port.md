# Porting UI capabilities from fusebox-migration into bb-kit

**Revision 2.** Supersedes r1 entirely. r1 plus the principal design-systems
review of it are preserved in `.opencode/plans/fusebox-port-review.md`; this document is
what to build.

Status: **proposal, not yet filed in the ledger.**

## The scope decision, recorded

The review's central recommendation was to cut nine of sixteen beads and ship
four or five exports instead of fourteen. Its argument throughout was *no
consumer yet*: bb-kit's first user is a portfolio, these components exist to
make a data workbench work, and r7 §3.6 says an example becomes a component
only after the same shape has held across three uses.

**That argument is rejected, by the kit's owner, who is the consumer.** The
purpose of this kit is to support a large array of different interfaces, and a
kit without a useful component set cannot do that. "Wait for a consumer to
ask" is the right instinct for a library serving strangers; it is the wrong
instinct for a kit whose author is building the things that will use it and
already knows what they need.

So **nothing is cut for want of a consumer.** Waves 4 and 5 are in. What is
kept from the review is every factual correction and every interaction gotcha
— and those are substantial, including two beads that broke each other.

Three things the review changed on their own merits, not on consumer grounds:

1. **Build on Radix where Radix is already installed** (see correction 1).
   This is not a cut; it is the same components with the hard parts already
   solved.
2. **No shared base under the two trigger components** — a Rule 5 call. Both
   components still ship.
3. **No semantic wrappers on the status badge** — follow `Text`'s `tone`
   precedent. One component with a role-valued prop, not four exports.

## Corrections that reshape the work

**1. `radix-ui` 1.6.7 is already a direct dependency, and floating-ui comes
with it.** Verified on disk: `@floating-ui/dom` 1.8.0,
`@floating-ui/react-dom` 2.1.9, and `@radix-ui/react-{popover, progress,
collapsible, toggle-group, radio-group, toolbar, tabs, dismissable-layer,
focus-scope, portal}`. The kit imports only `react-slot` today; the
meta-package is declared and unused.

`globals.css` already carries a shadcn interop block (the `dark:` variant, the
`--color-*` aliases, the base border rule) and `package.json` has a
`registry:build` script. The kit's established position is compose over Radix
where Radix is right. r1 argued for hand-writing 25 lines of positioning
"rather than adding floating-ui" — a cost that does not exist.

The hand-written positioning is also weaker than r1 claimed. `keepOnScreen`
does not flip; it tries below, then above, then clamps, so a panel taller than
both gaps ends up overlapping its own anchor. floating-ui's `flip` picks the
side with more room and `size` shrinks the panel instead. Fusebox survives this
because its panels are a known height in a known app.

**2. Two beads in r1 break each other.** Bead 11's `Toolbar` has
`backdrop-filter: blur(10px)`, which makes it a containing block for
`position: fixed` descendants. So r1's "fixed, so no scrolling ancestor can
clip it" is false for any trigger inside the toolbar — which is exactly where
triggers live. Fusebox recorded both halves of this: `showPop`
(13-picker.js:119–121) reparents into the nearest open `<dialog>` because a
fixed element on `document.body` renders under a modal's top layer, and
styles.css:742/765 notes *"the toolbar's backdrop-filter would trap a fixed
box."* Radix's `Portal` + `DismissableLayer` handle both.

**3. The `danger` triple is the wrong template.** `src/tokens/palette.ts` has
forest's `danger: #AC1A1C`, `danger-surface: #AC1A1C`, `text-on-danger:
#FFFFFF` — `danger-surface` is a *saturated fill* carrying white text. Status
pills need the opposite: ink on a soft tint (fusebox's `--ok: #2C7355` on
`--ok-soft: #DCEDE4`). bb-kit has no soft tint for any status role. So bead 1
is three roles' work, not two: `success-soft`, `caution-soft` **and**
`danger-soft`, or the danger status badge is the odd one out.

**4. Fusebox already answered the segmented-control semantics question.**
`.segbtn[aria-selected=true]` is invalid on plain buttons, but the picker's
mode strip at 13-picker.js:447 is a correct `role="radiogroup"` with
`role="radio"` children and `aria-checked`. Use radiogroup.

**5. Citations in r1 that were wrong.** `min-width: 0` is on `.rightcol` and
`.side`, not on `.app`; the second grid track is `minmax(0, 1fr)`, which does
that job. `overscroll-behavior: contain` is on inner panes
(`.mapane`, `.csv-grid`, `.ctx-files`), **not** the sidebar scroller — port it
deliberately, don't claim it as proven. **Two** breakpoints collapse the shell
(styles.css:1101 and 1477), not one. `.syncstat` is at line 530. The left/right
`showPop` variant exists only to place the tooltip that was dropped, so it has
no surviving consumer.

**6. Reduced motion is not ported anywhere.** Fusebox covers almost all of it
with a blanket `@media (prefers-reduced-motion:reduce){*{animation:none
!important;transition:none!important}}` at styles.css:1680. bb-kit has no such
rule and should not add one, so **every** bead below that animates writes its
own `motion-reduce:`. None of this travels for free.

## Cross-cutting work the beads all depend on

These are not optional and r1 omitted them.

**A z-index / layering contract.** No bead can say "one step above the scrim"
until the kit has a documented scale, and fusebox's own numbers (`.toolbar` 20,
`.askbox` 60, `.pop-scrim` 70, `.pop-clone` 71, `.buildpop` 90) are ad hoc.
Either define a named layer scale or put floating surfaces in the top layer via
the `popover` attribute / `<dialog>`, which sidesteps the question. Decide this
inside bead 2, since everything floating inherits it.

**Controlled vs uncontrolled, stated once.** `SearchField` is strictly
controlled and `search-field.tsx` documents why (an uncontrolled value means
the clear button never appears); `Badge` is controlled too. Popover,
Collapsible, SegmentedControl and the expanding input all need an explicit
answer. Radix gives both modes; pick the kit's default and write it down.

**`"use client"` per piece.** r7 §3.8 flags this as the thing that fails
silently. This batch adds more browser-only components than the kit currently
has in total. Every bead states where it runs.

**Touch targets.** r7 §5.6's 24px minimum is a mouse floor. `.mapline`'s
negative-margin expansion reaches roughly 32×30px and `.iconbtn` is 30px —
both under 44px. Fusebox has exactly one `@media (hover:none)` rule in 1,922
lines, for the one hover-revealed control. Every hover-revealed affordance in
this port needs a touch answer; they do not share one.

**Animation interruption.** Nothing in r1 says what happens when a transition
reverses mid-flight. CLAUDE.md: a half-committed flourish is worse than none.
Each animated bead states its interruption behaviour.

## The beads

Nineteen. Each lists what travels, and the gotchas that must land with it.

### Wave 0 — unblocks everything

**1. Status color roles: `success`, `caution`, and soft tints for all three.**

Named to match the existing `danger` in word-style. Each needs ink, a soft
tint, and on-color text; `danger-soft` is added so the three behave alike.
Across two palettes × two modes, passing the existing contrast checks, with
tokens regenerated.

Gotchas: `light-dark()` freezes at specification and alias vars resolve once at
root (`light-dark-freezes-at-specification`,
`color-alias-vars-resolve-once-at-root-hand`); a new role needs its line in
globals (`new-role-needs-a-color-line-in-globals`); light stacks run out of
luminance room (`light-stacks-run-out-of-luminance-room`). This is a day of
careful color work, done alone and looked at in Storybook before anything
consumes it.

Also decide here: the **scrim** value, which fusebox leaves identical in both
modes and which therefore is not yet a role.

### Wave 1 — floating surfaces

**2. `Popover`, on Radix.**

`@radix-ui/react-popover` with the kit's paint. What comes free and would
otherwise have to be rediscovered: portalling out of clipping and
containing-block ancestors, Escape, click-outside with correct pointer-down/up
semantics, focus into the panel and back to the trigger on close (including
when the trigger unmounted), `aria-expanded`/`aria-controls`/`aria-haspopup`,
collision flip and shift, and `visualViewport` handling so an anchored panel
over a focused input is not hidden by the iOS keyboard.

Width clamped `min(Npx, calc(100vw - 32px))`. Establishes the layering contract
above.

`useAnchoredPosition` still ships as a kit export for anchoring things that are
not popovers, but as a thin wrapper over `useFloating` with `flip`,
`shift({padding: 8})`, `offset(6)`, `hide` and `autoUpdate` — not hand-written
arithmetic.

**3. Popover scrim + trigger-lift.**

Fusebox's idea, kept: when a popover opens over a scrim, the trigger reads
*above* the scrim so trigger and panel are one piece instead of the trigger
sitting dimmed underneath.

Rebuild rather than port — fusebox clones the DOM node onto `document.body` at
a fixed rect (`.pop-clone`, `position: fixed !important`); in React this is one
component rendered in two places from one piece of state. Needs the scrim role
from bead 1 and the layer scale from bead 2.

### Wave 2 — triggers and selection

**4. `InlineTrigger`** (from `.mapline`, styles.css:467).

Inline-flex value + chevron, 4px gap, `padding: 6px 8px` with **matching
`margin: -6px -8px`** so the hit area exceeds the text without shifting
surrounding layout. Hover wash; inset 1px accent ring when open; chevron 12px,
quiet→accent on hover, rotating on a 150ms transform transition.

The negative-margin hit expansion is the detail worth encoding once.

**5. `BlockTrigger`** (from `.cname`, styles.css:247).

A block button whose chevron is `display: inline` with `margin-left: 3px` and
`vertical-align: -1px`, so a **wrapping** label keeps its chevron at the end of
the last line instead of stranded in a flex column.

No shared base with bead 4 — different box model, different DOM, Rule 5. The
hover wash, focus ring and chevron transition both want already exist in
`pressable` and ghost `Button`.

Chevron angle is **derived from what the trigger opens**, not named in a
wrapper: a Popover trigger and a Collapsible trigger already know. r1's
"90° means beside, 180° means below" rule is not actually in the fusebox CSS —
`.pk-grp-label` sits at 90° at rest and opens a menu, while `.mapline` rotates
to 90° opening a panel below itself.

**6. `SegmentedControl`.**

Paint from `.seg`/`.segbtn` (styles.css:215): inline-flex on a surface with a
1px border, 6px outer radius, 3px padding, 4px inner radius, a quiet monospace
count inside each button with `font-variant-numeric: tabular-nums`, and the
selected item taking a surface plus a one-step shadow. A toolbar variant
inverts to ink-on-page.

Built on `@radix-ui/react-radio-group` (or `toggle-group`), which brings the
keyboard contract the paint does not: arrows move **and** select, one tab stop
for the group, roving tabindex.

Gotchas: fusebox's selected shadow is a hardcoded `rgba(19,24,32,.10)` that
would fail the Rule 7 test — use `--shadow-xs`, which is the same geometry and
already splits by mode. And selection is marked by fill and shadow alone, with
no weight or border change, which fails the distinguishable-without-color
standard `badge.tsx` holds itself to. Add the weight change.

**7. Trigger state dot** (from `.raildot`, styles.css:644).

A 6px dot at the trigger's top-right with a 2px ring, shown when there is
something to report; hover and `aria-expanded` share one look.

**The one genuinely unresolved design question.** Fusebox's ring is
`0 0 0 2px var(--surface)` — the color of whatever is behind it — and bb-kit
gives a component no way to ask what surface it sits on. A `--dot-ring`
variable is out: `bbk-ge7` ruled out bespoke custom-property knobs, all
overrides go through `className`.

Proposed: default the ring to the `card` role, since triggers predominantly sit
on cards and surfaces, and let a caller elsewhere override via `className` —
Rule 6's normal channel rather than a new knob. Document the default.

### Wave 3 — small and independent

**8. `Progress`,** on `@radix-ui/react-progress`.

Brings `role="progressbar"` and the value/max/indeterminate aria wiring. The
kit supplies the track and fill paint. The label row with its right-aligned
percentage is `HStack` + `Text` at the call site, not part of the component.

**9. `Collapsible`,** on `@radix-ui/react-collapsible`.

Brings animate-on-height, controlled and uncontrolled, and `aria-controls`.
Absorbs fusebox's eyebrow shape (`.eyebrowbtn`, styles.css:1538) — a small
label with a 180°-rotating chevron — which is simply this component's trigger.

**10. `StatusBadge`.**

From `.pill` (styles.css:1080): 10px, uppercase, 0.08em tracking, weight 600,
`1.5px 6px` padding, 2px radius, ink on a soft tint. `tone` is role-valued —
`success` · `caution` · `danger` · `quiet` — with **no** semantic wrappers,
following `Text`'s precedent of six tone values and no wrapper components.
`quiet` covers neutral and the existing `highlight` role covers info if
anything ever needs it, so no `info` tone.

A separate component from `Badge`, not a tone on it, because they are different
**elements**: `Badge` is a `<button>` with `aria-pressed`, a focus ring,
`pressable`, `active:scale` and a disabled state; this is a `<span>` with none
of it. Folding them would mean a prop that removes half of `Badge`'s
behaviour, which Rule 2 forbids outright. They do not even share geometry —
`Badge`'s radius is half its height (a pill, for documented wrapped-label
reasons) while this is a 2px near-rectangle.

Name is worth one more thought: `Tag` or `Chip` would stop a reader asking
which badge they want.

### Wave 4 — the shell

Wanted in full. The toolbar, the shell and sticky offsets are expected to be
common across the interfaces this kit is for.

**11. `Toolbar`.**

Sticky, translucent via `color-mix(in srgb, var(--color-page) 92%, transparent)`
with a 10px backdrop blur. The portable insight is the right cluster:
`margin-left: auto` with `flex: 0 0 auto` so it **cannot shrink below its
content**. Flexbox defaults every item to `flex-shrink: 1`, so without it the
progress label truncates and the icons tighten at medium widths — deforming
individually instead of wrapping. Pinned, the whole cluster drops to its own
row and stays right-aligned.

**Gotcha, and it is the sharp one:** `backdrop-filter` makes this a containing
block for `position: fixed` descendants, so any floating surface anchored to
something inside the toolbar must portal out (bead 2 handles it, but the two
beads have to land knowing about each other). Also relevant:
`flex-controls-need-wrap-anywhere`.

**12. App shell with a sticky side pane.**

Two-column grid, `auto minmax(0, 1fr)`, with `min-width: 0` on the column
*contents* (not the grid — correction 5). Sidebar `position: sticky` at full
viewport height, scrolling independently. Keep the doubled `100vh` then
`100dvh` declarations in that order — a deliberate fallback. **Two**
breakpoints collapse it to one column.

`overscroll-behavior: contain` is a deliberate addition here, not a port: in
fusebox it is on the inner panes, not the sidebar.

**13. Sticky-height publisher.**

A `ResizeObserver` publishing the toolbar's measured height as a CSS custom
property that sticky headers below it, anchor `scroll-margin-top`, and
full-height pane calculations all read. Fusebox proves the shape: written once
from `10-mast.js:139`, read in exactly eleven places.

No CSS primitive replaces this. Anchor positioning anchors one element to
another and does not give unrelated sticky headers a shared offset; container
queries query a container's own size, not a sibling's height. This clears
"never read the screen size" — writing a custom property from an effect is not
a render-time read, there is no hydration mismatch, and the authored fallback
holds on the server.

Two changes from fusebox. It writes to `document.body`, permitting exactly one
toolbar — scope it to the provider element. And the variable name becomes part
of the public contract, because consumers' own CSS reads it, so it can never
change: name it deliberately.

Honest accounting: fusebox's eleven consumers each write
`var(--stack, 68px)`, so the fallback magic number is repeated eleven times
anyway. The observer buys correctness when the bar wraps, not authoring
economy. Still worth it — the wrap case is the one that breaks.

Lives inside `Toolbar` with a documented variable name rather than as a
separate named export.

### Wave 5 — wanted in full

**14. `useAsyncCallback`,** filed against r7 §3.7 as its own bead.

Already on the spec's "likely next" list. It is filed separately and **designed
on its own**, not shaped by the save-status glyph's needs — a per-cell save
with retry is one consumer, and letting it drive the API is the backwards order
"build capabilities, not features" exists to prevent. Bead 15 then builds on
it.

**15. Save-status indicator.**

From `.syncstat` (styles.css:530): positioned out of flow so the glyph appears
beside a value without moving it or growing the hover box; a reserved slot held
in **all** states, including an invisible idle node so the change morphs rather
than jumps; a pulsing dot in flight; a dot→check swap on success (opacity plus
a 0.4→1 scale); a retry affordance pulled by negative margin into that same
slot on failure.

Scoped down: the four states, the reserved slot and the morph are the
component. The retry **action** is a child the caller passes. Fusebox's failure
*layout* — attempted value in danger ink with the previous value quiet beside
it — stays in fusebox; that is an editable data-grid cell, not a kit concern.

Gotchas: reduced motion is **not** ported (correction 6) — write
`motion-reduce:` for the pulse and the morph. And state the interruption
behaviour: a second save starting while the first resolves will visibly stall a
180ms opacity + 260ms transform morph.

**16. Expanding input.**

Collapsed is `width: 0` with no border or padding, so it occupies nothing and
the trigger sits alone; open animates width, padding and opacity together to a
target width. Two consumers in fusebox with **different triggers** — the search
box expands on toggle, the nav ask field grows 216→324px on focus — which is
what makes the trigger the caller's and the animation the component's.

Explicitly **not** `Reveal` (r7 §3.7). Reveal is an element arriving from
nothing and growing into its natural size, possibly with blur. This is a
control resizing itself while holding its position.

Gotchas, and this bead has the most:
- At `width: 0` the input is **still focusable and still in the tab order** — a
  keyboard user tabs into an invisible field. Needs `inert` or `visibility`
  when collapsed.
- Animating `width` triggers layout every frame and reflows the row beside it.
  Accept it deliberately or animate a transform-based alternative.
- Focus contract: what happens on tab-out mid-animation, and does closing it
  while focused return focus to the trigger.
- Interruption: toggling twice quickly leaves a 180ms width and a 120ms opacity
  transition out of phase.
- Fusebox's `min(280px, 42vw)` reads the viewport; a container query is better
  here, because the toolbar is not the viewport.

**17. Searchable grouped list.**

From the picker's `.pk-fields`: a search head over a scrolling list of grouped
rows; non-matching rows hide and a group whose rows all hid hides too.

Gotchas, all real:
- Fusebox's filter is a single `includes` over one concatenated lowercased
  string (13-picker.js:440, 754), so "name col" fails to match a row whose
  haystack reads "col name" — terms must be adjacent and in order. Split on
  whitespace and require every token.
- Use `useDelayedValue` / `useFilteredItems`, which already exist for exactly
  this. Fusebox writes `hidden` across every row per keystroke; in React that
  is a full re-render per character.
- Needs an `aria-live` result count, arrow-key navigation through visible rows,
  an explicit decision on `role="listbox"`/`option` (or a statement that it is
  not one), defined behaviour when the active row is filtered out from under
  the keyboard, and a virtualization answer for long lists.

**18. The picker, as a Storybook story.**

`Popover` + `SegmentedControl` + searchable grouped list, composed at a call
site. Not a component — Rule 2.

This exists as its own bead because "a composition at a call site" otherwise
means nobody ever builds it and nobody finds out whether the pieces fit. The
story is the proof, and Storybook is the acceptance step anyway.

**19. Chat thread + composer.**

A thread, a composer, a thinking state, a send button disabled on empty, the
panel anchored and re-pinned by bead 2's hook.

Little of fusebox's `22-ask.js` travels — 226 lines mostly fighting
document-level event delegation that bb-kit does not have. The visual shape is
in `.askwrap`/`.askbox`/`.askcard`/`.askans`/`.askform` and the fact that the
box is anchored like every other floating surface.

## Dependency edges

- **1 gates everything.** It also settles the scrim role.
- **2 gates 3, 17, 19** and settles the layer contract everything floating
  inherits.
- **2 ↔ 11 are mutually constraining** — the toolbar's `backdrop-filter`
  changes how a popover anchored inside it must portal. Whichever lands first,
  the other has to know. r1 missed this entirely.
- **4, 5, 6 gate 18.**
- **11 → 12 → 13** land as one chain.
- **14 gates 15.**

Suggested order within that: wave 0 alone and looked at. Then wave 3, which is
small, independent of the popover work, and gets visible components into
Storybook early. Then wave 1, then wave 2, then wave 4 as its chain, then wave
5. Wave 3 before wave 2 is the one sequencing point the review argued and it is
right for reasons that have nothing to do with consumers: it is the cheapest
path to something on screen.

## Settled decisions

Recorded 2026-10-21. These were the five open questions; all are now closed.

**1. Bead 7's dot ring → default to the `card` role, override via
`className`.** The ring exists because the dot overlaps the trigger's glyph —
fusebox puts a 6px dot over a 28px icon in a 30px box, so the overlap is
structural. `card` is the right default because triggers predominantly sit on
cards and surfaces. The custom-property knob is forbidden by `bbk-ge7` and
`className` is Rule 6's channel regardless, so the rare off-surface caller
pays one utility.

**2. Bead 10's name → `StatusBadge`.** `Tag` implies taxonomy, which is
exactly what `Badge` already does for filtering. `Chip` is Material's word and
"filter chip" is also `Badge`. CLAUDE.md asks for the fewest words that are
*unambiguous*; `Badge` is taken, so `Status` is load-bearing, not padding.

**3. Layer contract → a documented four-step z-index scale, not the top
layer.** Radix's Portal already fixes the real bug: portalling to the body
escapes the Toolbar's `backdrop-filter` containing block. The top layer would
also fix it, but Radix does not use the `popover` attribute, so that means
fighting the library for a problem already solved. The kit has **zero**
z-index anywhere today, so this is a first definition rather than a retrofit.

Four named steps, exposed as tokens so a consumer can relate their own values:
sticky chrome, scrim, lifted trigger, floating panel. The top layer stays
available later for anything that must escape a transformed ancestor.

**4. Bead 13's variable → `--sticky-top`.** It names what a consumer writes
into `top:`, not where the number came from. `--toolbar-height` names the
source and breaks the moment a second element contributes to the offset;
`--stack` is fusebox's word and means nothing outside that codebase.
Unprefixed, matching the existing `--radius-*` / `--shadow-*` /
`--ease-standard` convention.

**5. Bead 16 → animate `width` deliberately; there is no transform
alternative.** Occupying zero space when collapsed *is* a layout fact, so
anything preserving it animates layout. `scaleX` distorts the text and
placeholder. Holding the input at full width and clipping avoids the thrash
and defeats the purpose. `interpolate-size` with `width: 0 → auto` is still
layout.

So: accept the cost, keep it to one element in a short row, and do not animate
siblings in the same frame. The actual defect in fusebox's version is not
performance — it is that a zero-width input stays focusable and in the tab
order. That is what the bead fixes.

## Still open

Nothing. All five settled above.

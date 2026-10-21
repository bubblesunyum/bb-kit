# Principal design-systems review of the fusebox port proposal

Reviewer: principal front-end engineer, design systems and component
libraries. Reviewing `.opencode/plans/fusebox-port.md`. Verbatim report.

---

I read the proposal, CLAUDE.md, r7 §2/§3/§11, bb-kit's `src/`, and the fusebox
source behind every claim my conclusions rest on. Most of the citations check
out. One premise does not, and it is the one that question 1 is built on.

## Factual corrections, before the answers

**1. floating-ui is already installed. So is Radix Popover, Progress,
Collapsible, ToggleGroup, RadioGroup, Toolbar, and Tabs.**

This is the finding that reshapes the proposal. `package.json` lists
`"radix-ui": "^1.6.7"` as a **direct dependency**. That meta-package depends on
`@radix-ui/react-popper`, which depends on `@floating-ui/react-dom`. Verified
on disk:

- `node_modules/@floating-ui/dom` → 1.8.0
- `node_modules/@floating-ui/react-dom` → 2.1.9
- `node_modules/@radix-ui/{react-popover,react-progress,react-collapsible,react-toggle-group,react-radio-group,react-toolbar,react-tabs,react-dismissable-layer,react-focus-scope,react-portal}` → all present

The kit currently imports only `@radix-ui/react-slot` (in `surface.tsx`,
`stack.tsx`, `card-link.tsx`, `list-item.tsx`). The `radix-ui` meta-package is
declared and shipped but unused. So the proposal frames bead 2 as "take 25
lines rather than add floating-ui," when the real choice is "hand-write 25
lines, or import a library already in the dependency tree at zero install
cost." That is a different question with a different answer.

It also matters that `globals.css` spends a whole block on shadcn interop — the
`dark:` custom variant, the `--color-*` aliases, the base border rule — and
`package.json` has a `registry:build` script. The kit has already taken the
position that dropped-in shadcn components are a supported path. shadcn's
`popover`, `progress`, `collapsible`, `toggle-group` and `tabs` are thin Radix
wrappers. Four of the sixteen beads are things the kit has already paid the
dependency cost for.

**2. The `danger` triple is the wrong template for `caution` and `success`.**

The proposal says the new roles should "follow `danger`'s exact shape." They
can't, for the thing that needs them most. In `src/tokens/palette.ts`, forest's
`danger: #AC1A1C`, `danger-surface: #AC1A1C`, `text-on-danger: #FFFFFF` —
`danger-surface` is a **saturated fill** carrying white text.

Fusebox's `.pill` (styles.css:1080) needs the opposite:
`color: var(--ok); background: var(--ok-soft)` where `--ok: #2C7355` and
`--ok-soft: #DCEDE4`. That is ink-on-soft-tint. bb-kit has no soft tint for
*any* status role, including `danger`. So bead 10 as written cannot be built
from bead 1 as written. You need a fourth value per role (`*-soft`) or a
documented `color-mix` recipe — and if you add `success-soft` and
`caution-soft`, you also need `danger-soft`, or `DangerBadge` is the odd one
out. Bead 1 is understated: it is three roles' worth of work, not two.

**3. Fusebox already has valid segmented-control semantics — in the other half
of the same app.**

The proposal is right that `.segbtn[aria-selected=true]` (styles.css:221) is
invalid on plain buttons. But the picker's mode strip, which the proposal wants
to reuse as the same `SegmentedControl` (bead 6, and the picker composition),
is already a correct radiogroup: `13-picker.js:447` renders
`role="radiogroup" aria-label="How it maps"` with `role="radio"` children and
`aria-checked`. Fusebox answered this question itself. The answer is
radiogroup.

**4. Smaller things the proposal gets wrong, none fatal:**

- `min-width: 0` is **not** on both grid columns. `.app` (styles.css:161) has
  none; `.rightcol` (162) and `.side` (163) each have it. The second track is
  `minmax(0, 1fr)`, which does that job. Fine, but don't copy a rule that isn't
  there.
- `overscroll-behavior: contain` is **not** on the sidebar scroller. `.side`
  (163–164) has `overflow-y: auto` and nothing else. The property is on
  `.ctx-files`, `.csv-grid`, `.mapane` — inner panes. Port it deliberately if
  you want it; don't claim it as proven.
- **Two** breakpoints collapse the shell to one column (1101 and 1477), not
  one.
- Reduced motion on `.syncstat` is not specific. It falls out of a global
  `@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`
  at styles.css:1680. bb-kit has no such rule and shouldn't, so bead 14 has to
  write its own `motion-reduce:` and the proposal shouldn't count it as ported.
- The `--stack` fallback magic number is written **eleven times anyway** —
  every consumer reads `var(--stack, 68px)`. The argument for bead 13 is "a
  magic number repeated eleven times breaks the moment the bar goes to two
  rows," but the fallback is exactly that repeated magic number. The observer
  protects the runtime case, not the authoring case.
- `.syncstat` is at styles.css:530, not ~521. Immaterial.
- The left/right `showPop` variant the proposal wants to generalize into bead 2
  exists **only** to position `#pkpop` — the tooltip that decision 1 deletes.
  Not a reason to drop it, but it has no surviving consumer in this port.

**5. The claims I checked that are correct:** `keepOnScreen` at
13-picker.js:666 (6px gap below, flip above, 8px clamp all four edges —
verbatim as described); `repositionPickers`/`requestPickerPlace` at 279–301
with `{capture:true, passive:true}` and anchor-off-screen dismissal; `showPop`
at 118; `.mapline` genuinely defined twice (393 and 467) with negative margins
`margin:-6px -8px` matching `padding:6px 8px`, inset accent ring at 518,
`rotate(90deg)` at 519, 150ms transform transition at 520; `.cname` with
`display:inline` chevron, `margin-left:3px`, `vertical-align:-1px` at 254;
`.bar-right` with `margin-left:auto; flex:0 0 auto` at 286; `.raildot` at 644;
`.pill` at 1080; `--stack` written to `document.body` at 10-mast.js:139 and
read in exactly 11 places; the search haystack is a precomputed lowercased
`data-q` string filtered by a single `includes` at 13-picker.js:754–756.

## The seven questions

### 1. Hand-written positioning vs. floating-ui

**Use floating-ui — specifically, use Radix Popover, which wraps it.** The
proposal's cost model is wrong because the dependency is already there.

Beyond that, the 25 lines are not as good as the proposal says. `keepOnScreen`
does not flip; it *tries below, then tries above, then clamps*. If neither side
fits, `if(top < 8) top = 8` leaves the panel overlapping its own anchor.
floating-ui's `flip` picks the side with more room and `size` lets the panel
shrink instead of overlapping. Fusebox gets away with this because its panels
are a known height in a known app. A kit panel is an arbitrary height in an
unknown app.

The 25 lines also solve only the arithmetic. The parts that actually make a
popover work are not in them, and are in Radix: escape to close, click-outside
with correct pointer-down/up semantics, focus moving into the panel and
returning to the trigger on close, `aria-expanded`/`aria-controls` wiring,
inert background, the top-layer problem below, and scroll-locking choices.

And there is a trap fusebox already hit and recorded, which the proposal does
not mention. `showPop` (13-picker.js:119–121) reparents the popover into the
nearest open `<dialog>` when the anchor is inside one, because a
`position: fixed` element on `document.body` renders **underneath** an open
modal dialog's top layer. Separately, styles.css:742 and 765 record the
inverse: *"the toolbar's backdrop-filter would trap a fixed box."* The Toolbar
in bead 11 has `backdrop-filter: blur(10px)`, which makes it a containing block
for `position: fixed` descendants. So bead 3's "`position: fixed` so no
scrolling ancestor can clip it" is **false inside bead 11**, which this same
proposal also adds. Two beads in the same batch that break each other.

Radix's `Portal` + `DismissableLayer` handle both. Hand-rolling means
rediscovering them.

If the owner wants `useAnchoredPosition` as a kit export anyway, make it a thin
wrapper over `useFloating` from `@floating-ui/react-dom` with `flip`,
`shift({padding: 8})`, `offset(6)`, `hide` and `autoUpdate`. That is about the
same number of lines, keeps the terse call site the kit's ethos wants, and the
dependency is free. I would not write the arithmetic.

### 2. Trigger buttons: one base with two wrappers, or two components?

**Two components, and do not build the "base."**

By the project's own Rule 5 this is not close. The proposal itself says the
`.cname` chevron solution is "a genuinely different structural solution, not a
variant." It is: one is an inline-flex row with a flex-none chevron, the other
is a block with an inline chevron that rides the last line of wrapped text.
Different box model, different wrapping behaviour, different DOM. The shape
changed. Two components.

A shared base between them would contain the hover wash, the focus ring, the
open ring and the chevron colour transition — and every one of those already
exists in `Button`'s ghost variant and in the `pressable` utility in
`globals.css`. Extracting a third abstraction to hold what two utilities
already hold is the HOC-shaped move CLAUDE.md warns against.

**The 90°/180° distinction is a knob in disguise, and it is also wrong.** The
proposal's own rationale — 90° means "opens beside me," 180° means "expands
below me" — is a statement about *where the panel goes*, which the component
already knows from being a Popover trigger or a Disclosure trigger. Derive it;
don't name a wrapper for it. Note also that fusebox is inconsistent here:
`.pk-grp-label svg` (styles.css:487) sits at `rotate(90deg)` at rest and opens
a *menu*, and `.mapline` rotates to 90° when expanding a panel *below* it
(518–519). The rule the proposal extracted from the CSS isn't in the CSS.

So: `PopoverTrigger` and `DisclosureTrigger` already imply their chevron. The
two value/name shapes are `InlineTrigger` and `BlockTrigger` (names negotiable)
and the chevron angle comes from what they're attached to.

### 3. Status badge vs. Badge

**Two components. The proposal is right, and for a better reason than it
gives.**

Not because one states and one filters — that is a semantics argument, and a
reviewer can always counter with "add `as='span'`." It's because they are
different **elements**: `Badge` is a `<button type="button">` with
`aria-pressed`, focus ring, `pressable`, `active:scale`, and a `disabled`
state. A status badge is a `<span>` with none of that. Merging them means
`Badge` grows a prop that removes half its behaviour, which Rule 2 forbids
outright ("never add a way to switch a part off").

Also, they don't share geometry the way the proposal says. `Badge`'s radius
(`src/components/badge.tsx`) is half the minimum height — 14/16/20px, a pill —
with a documented reason about wrapped labels. Fusebox's `.pill` is
`border-radius: 2px`, a near-rectangular chip. Same name, opposite shape.

**But cut the semantic wrappers.** `SuccessBadge` / `CautionBadge` /
`DangerBadge` is three more exports to say what `<StatusBadge tone="success">`
says. Rule 4's case for `PrimaryButton` is that `primary` is the default and
the name is what an agent types from habit. Nothing is the default here, and no
agent has a habit of typing `CautionBadge`. The kit already has `tone` as a
role-valued prop on `Text` with six values and no wrappers. Follow `Text`.

Name it `StatusBadge`, or — better, since the geometry is a rectangular chip
and not a pill — `Tag` or `Chip`, which stops the next reader asking which
badge they want.

### 4. The sticky-height publisher

**Build it, but it is smaller than the proposal thinks, and it is not
obsoleted by modern CSS.**

CSS anchor positioning does not solve this. It anchors one element to another;
it does not give eleven unrelated sticky headers a shared `top` offset.
Container queries don't either — they query a container's size, not a sibling's
height, and `cqh` units are the wrong axis. There is no CSS primitive for
"publish this element's measured height to a subtree." So the ResizeObserver
stands.

The proposal is right that this clears "never read the screen size" — writing a
custom property from an effect is not a render-time read, there is no hydration
mismatch, and the fallback holds on the server.

Two corrections. First, scoping to the provider element instead of
`document.body` is correct, but then the observer has to write to a **named**
property that's part of the public contract, because eleven consumers in *user*
code read it. Pick the name carefully; it is an export that can never change.
Second, the "eleven places" argument is weaker than stated, because every one
of those eleven reads is `var(--stack, 68px)` — the magic number is already
written eleven times as the fallback. The observer buys correctness when the
bar wraps, not authoring economy.

Scope it down: this is not a user-facing primitive, it is one hook plus one CSS
variable. It should be internal to `Toolbar` with a documented variable name,
not a separately named export. That cuts one export.

### 5. Bead 14 — one bead or two, and does the async hook belong here?

**Two beads, and the hook does not belong to this port.**

`useAsyncCallback` is already on r7's §3.7 list as "likely next." Letting a CSS
port drag it in means its API gets designed by one consumer's needs — a
per-cell save with retry — rather than by the general case. That is exactly the
backwards order the kit's "build capabilities, not features" line is trying to
prevent. File the hook as its own bead against §3.7, design it on its own, then
build the glyph on top.

The glyph bead is also mis-sized. It contains: a four-state reserved-slot
indicator, a pulse animation, a dot→check morph, a failure layout showing
attempted-vs-previous value, and a retry button positioned by negative margin.
That is three or four components' worth, and the failure layout in particular
is **not portable** — "the attempted value in danger ink with the previous
value quiet beside it" is specific to an editable cell in a data grid. bb-kit's
first consumer is a portfolio. There is no cell.

Cut bead 14 to: a small indicator that reserves its slot and animates between
idle / pending / done / failed, with the retry action as a child the caller
passes. Everything about values and cells stays in fusebox.

### 6. Which of the fourteen should not exist

See the next section. Short version: I'd ship **five or six** of the sixteen
now, and the net new export count should be around **four**, not fourteen.

### 7. Decisions to reopen

- **Decision 1 (drop Tooltip): agree, keep it dropped.** `--tip-bg`/`--tip-fg`
  are hardcoded near-black in both themes (styles.css:26–27, 94–95) and
  `#pkpop` has literal `#fff` and `#B9C6CF` scattered through it (497,
  553–571). It would fail the Rule 7 test as written and the owner rejected the
  look. Correct call.
- **Decision 2 (role shape): reopen.** As above — the status pill needs
  ink-on-soft-tint, which `danger`'s triple does not provide. Decide the shape
  before bead 1 lands, because bead 1 is the one thing that cannot be changed
  later without touching every palette.
- **Decision 3 (three tones): agree, and go further.** Reuse `quiet` for
  neutral as proposed, and note the kit already has `highlight` +
  `text-on-highlight`, which covers "info" if anything ever needs it. Don't add
  `info`.
- **Decision 5 (drop the mono chip): agree.** Clean cut.
- **Decision 7 (drop overflow measurement): agree.** There is no algorithm in
  the source to port.
- **Decision 6 (picker and chat decompose): agree in principle, but it has a
  hidden cost.** "A composition at a call site" means nobody ever builds the
  composition, so nobody ever finds out whether the pieces fit. If the picker
  is the proof that `Popover` + `SegmentedControl` + `SearchableGroupedList`
  compose, build it as a **Storybook story**, not a component. Otherwise the
  kit ships three pieces that have never met.

## What should not exist

I'd cut or fold **nine** of the sixteen.

| # | Bead | Verdict |
|---|---|---|
| 2 | `useAnchoredPosition` | **Cut as hand-written.** Either use Radix Popover directly, or make it a 20-line wrapper over `useFloating`. Not a kit export either way — it's an implementation detail of `Popover`. |
| 4 | Popover scrim + trigger-lift | **Cut from v0.** Clever, and real — but it is one visual refinement on a popover the kit does not have yet. Radix gives you a dismissable layer; the lifted-trigger effect is a second pass once someone complains the trigger looks dimmed. Also note fusebox's own `--pop-scrim` is `rgba(0,0,0,.18)` **identical in both modes** (styles.css:31, 103, 136), so it isn't even a role yet. |
| 5 | Trigger-button base | **Cut the base.** Keep the two shapes as two components. Three exports become two, and nothing is shared that `pressable` and `Button`'s ghost variant don't already hold. |
| 7 | Trigger state dot | **Cut.** It's a 6px absolutely-positioned dot. A consumer writes it in four Tailwind classes. Worse, it cannot be built correctly in bb-kit: the whole trick is `box-shadow: 0 0 0 2px var(--surface)` — a ring in *whatever colour is behind it* — and bb-kit's roles are `page`, `card`, `muted`, with no way for a component to ask what it's sitting on. You'd have to export a `--dot-ring` variable for the caller to set, which is a prop with extra steps. Revisit when two consumers want it. |
| 8 | `Progress` | **Don't build it. Use `@radix-ui/react-progress`**, already installed, and style it. It gives you `role="progressbar"`, the value/max/indeterminate semantics and the aria wiring. Writing `Progress` by hand in a kit that already ships Radix is re-solving a solved problem. (The label row with a right-aligned percentage is `HStack` + `Text`, at the call site.) |
| 9 | `Disclosure` | **Same.** `@radix-ui/react-collapsible` is installed. A styled wrapper over it is one small file and gets animation-on-height, controlled/uncontrolled, and `aria-controls` for free. |
| 10 | Status badge wrappers | **Cut the three wrappers**, keep the one component with `tone`. Three exports → one. |
| 13 | Sticky-height publisher | **Fold into `Toolbar`.** One documented CSS variable, no separate export. |
| 14 | Optimistic save status | **Split, and defer both.** The hook goes to §3.7 as its own bead. The glyph is interesting but has no consumer in a portfolio; it is the most speculative thing in the list. |

**What I'd actually ship, in order:**

1. Status roles (`success`, `caution`, and the soft-tint question for all three
   including `danger`) — the one thing nothing else can land without.
2. `Popover`, built on Radix. Portal, dismiss, focus return, collision
   handling, all included.
3. `SegmentedControl`, built on `@radix-ui/react-radio-group` or
   `react-toggle-group`.
4. `Collapsible` (the Radix wrapper) — absorbing the eyebrow shape as
   described.
5. `StatusBadge`.
6. The two trigger shapes, if a real consumer wants them. They're mostly
   `GhostButton` with a chevron.

Net new public exports: roughly four or five, which keeps r7 §11's concern
about surface growth honest instead of adding fourteen on top of thirty-five.

The expanding input (15) and the searchable grouped list (16) are both
genuinely good — see below — but neither has a bb-kit consumer yet, and the
portfolio won't produce one. Hold them.

## What is missing or underspecified

The proposal is detailed about pixels and almost silent about interaction.
These are the places it will break on contact.

**`Popover` (bead 3) has no interaction contract at all.** Missing entirely:
how it opens and closes (controlled, uncontrolled, or both); Escape;
click-outside and whether pointer-down or pointer-up dismisses (pointer-up
closes a popover when a user drags a text selection out of it — a classic bug);
where focus goes on open; where focus returns on close, including when the
trigger has unmounted; whether focus is trapped;
`aria-expanded`/`aria-controls`/`aria-haspopup`; whether it is a
`role="dialog"`; and arrow-key behaviour for any list inside. On touch:
`position: fixed` plus the iOS virtual keyboard means `window.innerHeight`
lies, and `keepOnScreen` reads `document.documentElement.clientHeight`, which
does not shrink for the keyboard — an anchored panel over a focused input will
sit under the keyboard. Radix's `visualViewport` handling covers this; 25 lines
do not.

**Stacking and containing blocks.** Already covered above, but to be explicit:
bead 11's `backdrop-filter` makes `Toolbar` a containing block for fixed
descendants, so bead 3's fixed panel is clipped by bead 11 if the trigger lives
in the toolbar — and the toolbar's right cluster is exactly where triggers
live. Also: no bead in the list establishes a z-index scale. The proposal says
"scrim at one z-layer, lifted trigger one step above, panel above that" without
saying what those numbers are or how a consumer's own `z-50` relates.
Fusebox's own numbers (`.toolbar` 20, `.pop-scrim` 70, `.buildpop` 90,
`.askbox` 60) are ad hoc and should not be copied. Either define a documented
layer scale or use the top layer (`<dialog>` / `popover` attribute), which
sidesteps it.

**Controlled vs. uncontrolled is unstated for every stateful piece** —
Popover, Disclosure, SegmentedControl, the expanding input. The kit has a clear
precedent: `SearchField` is strictly controlled and the comment in
`search-field.tsx` explains why (an uncontrolled value means the clear button
never appears). `Badge` is also controlled. Pick the same and say so, or say
explicitly where you're departing.

**SSR.** `useAnchoredPosition` reads `getBoundingClientRect` and
`document.documentElement.clientHeight`. Every one of these components is
browser-only and needs `"use client"`, which r7 §3.8 flags as the thing that
fails silently. The proposal never says which pieces run where, and it is
adding more browser-only components than the kit currently has in total. The
sticky-height publisher is the one case the proposal addresses — correctly.

**`SegmentedControl` keyboard behaviour is unspecified.** The semantics choice
(radiogroup, per the correction above) brings a keyboard contract with it:
arrow keys move *and select*, one tab stop for the whole group, roving
tabindex. That is not "add the right role to the existing buttons"; it's a
behaviour rewrite. Also: the selected state in fusebox is a background change
plus `box-shadow: 0 1px 2px rgba(19,24,32,.10)` — a **hardcoded colour** that
will fail the Rule 7 test, and a shadow that is nearly invisible in dark mode.
bb-kit's `--shadow-xs` is exactly `0 1px 2px var(--shadow-color-xs)` and
already splits by mode; use it. And the selected item is marked by fill and
shadow alone — no weight change, no border — so it fails the "distinguishable
without colour" standard that `badge.tsx` holds itself to.

**The searchable list (bead 16) has a weak filter and no keyboard model.** The
haystack is a single `includes` over a concatenated lowercased string
(13-picker.js:440, 754). So "name col" does not match a field whose haystack is
"col name" — the terms have to be adjacent and in order. Fine for an internal
tool, not fine for a kit export; split on whitespace and require every token.
Missing too: type-to-filter has no `aria-live` count, no arrow-key navigation
through visible rows, no `role="listbox"`/`option` or an explicit statement
that it is not one, nothing about what happens when the active row is filtered
out from under the keyboard, and no virtualization story for a long list. Also
`r.hidden = true` on each row is a per-keystroke DOM write across every row; in
React that's a re-render of the whole list on every character — the kit already
has `useDelayedValue` and `useFilteredItems` for exactly this and the bead
doesn't mention using them.

**The expanding input (bead 15) animates `width`, which is the one thing that
should not be animated.** `width` from 0 is a layout-triggering animation on
every frame, and it reflows the whole toolbar row beside it. Worse: at
`width: 0` with `padding: 0` and `border: 0`, the input is still focusable and
still in the tab order — a keyboard user tabs into an invisible zero-width
field. Fusebox gets away with it because the toolbar is small. For a kit, this
needs `inert` or `visibility` when collapsed, a focus contract (what happens if
you tab out mid-animation, and does toggling it closed while focused return
focus to the trigger), and an answer for animation interruption — toggling
twice quickly with a 180ms width transition and a 120ms opacity transition
leaves them out of phase. Also the `min(280px, 42vw)` target reads the
viewport, which CLAUDE.md permits in CSS but which a container query would do
better, since the toolbar is not the viewport.

**Animation interruption generally.** Nothing in the proposal says what happens
when a transition is reversed mid-flight. The `.syncstat` morph
(pending → done) at 180ms opacity + 260ms transform will visibly stall if a
second save starts while the first is resolving. CLAUDE.md's "a half-committed
flourish is worse than none" applies directly.

**Reduced motion is not actually ported.** As noted, fusebox covers
`.syncstat` and most of the rest via a blanket `*{animation:none!important}` at
styles.css:1680. Each bead needs its own `motion-reduce:` and should say so.

**Touch.** Nothing in the proposal addresses it. `.mapline`'s negative-margin
hit expansion gets the hit area to roughly 32×30px, under the 44px touch target
that `.iconbtn` at 30px also misses — r7 §5.6's 24px minimum is a *mouse*
floor. Fusebox has exactly one `@media (hover:none)` rule in 1,922 lines
(styles.css:736), for the hover-revealed ask button. Every hover-revealed
affordance in this port has the same problem and none of them have the same
fix.

**The `raildot` ring has no role to use.** Covered above under what to cut, but
worth repeating as a general point: the port keeps reaching for "the colour of
whatever is behind me," which fusebox has (`--surface`) and bb-kit deliberately
does not.

## Sequencing

The five waves are roughly right in shape and wrong in two places.

**Wave 0 is understated and should be the whole first pass.** If the soft-tint
question is real — and I think it is — bead 1 is "add three tones × three
values across two palettes × two modes, pass every contrast check, regenerate
tokens." That is a day's careful colour work, not a prerequisite tacked on. Do
it alone and look at it in Storybook before anything consumes it.

**Wave 1 collapses.** Beads 2, 3 and 4 become one bead: "Popover, on Radix."
The hook stops being an export. The scrim/lift drops out.

**Wave 2 and 3 should swap.** Wave 3's items (Progress, Disclosure,
StatusBadge) are small, independent, have no dependency on the popover work,
and are the ones most likely to find a consumer in a portfolio. Wave 2's
trigger buttons are the ones most specific to a data workbench. Build the cheap
general things first so the kit has something to show.

**Wave 4 should come last, or not at all in this round.** `Toolbar` → app
shell → sticky-height publisher is the one chain where the proposal's own
framing is honest ("lands as one chain") and where the payoff is lowest. A
portfolio does not need a sticky translucent toolbar over a two-column
sticky-sidebar shell with a measured-height publisher. This is the fusebox
*app* arriving in the kit, which is what r7 §1 says the kit is not. Build it
when a second consumer actually has a shell.

**Wave 5 should wait for a second consumer, all three beads.** The expanding
input has two consumers *in fusebox* and zero in bb-kit. The searchable grouped
list has one, in a data workbench. The save-status glyph has one, in a data
grid. §3.6's rule — an example becomes a component after the same shape has
held across three separate uses — points the same way. These are the
best-observed patterns in the proposal and the worst-justified beads.

**The dependency edges are mostly fine** given the collapses above, with one
addition the proposal misses: **bead 11 gates bead 3**, in the wrong direction.
The Toolbar's `backdrop-filter` changes how a Popover inside it must position.
Whichever lands first, the other has to know.

## Verdict

**Partly good, with one trap in it.**

The observational work is excellent and the proposal is honest about what it is
guessing at. The patterns it found are real: the negative-margin hit expansion,
the inline chevron that rides a wrapped last line, the non-shrinking right
cluster, the reserved slot that makes a status change morph instead of jump.
Those are the kind of details a kit exists to encode once, and they are the
reason this is worth doing at all.

The trap is scope. Sixteen beads and fourteen exports, into a kit whose own
spec already records a worry that thirty-five is too many, driven by a consumer
that is not bb-kit's consumer. Roughly half of these components exist to make a
data workbench work, and bb-kit's first user is a portfolio. Building them now
means designing APIs against a user who will never call them — and the
proposal's own strongest arguments (Rule 3, "code with no user cannot be
reviewed," §3.6's three-uses rule) all point at cutting, not building.

The second trap is the dependency framing. Declining floating-ui on the grounds
that the kit prefers small hand-made pieces sounds principled right up until
you notice floating-ui is already installed, Radix Popover is already
installed, and the kit's stylesheet has a dedicated block for making dropped-in
shadcn components work. The kit's actual position is "compose over Radix where
Radix is right." Hand-writing a popover against that is not restraint; it is
the kit disagreeing with itself and losing escape, focus return, top-layer
handling and virtual-keyboard positioning in the process.

Take the colour roles, the Popover on Radix, the SegmentedControl as a
radiogroup, the Collapsible, and the StatusBadge. Write the picker as a
Storybook story to prove they compose. Keep the rest of this document — it is a
good field guide — and come back to it when a consumer asks.

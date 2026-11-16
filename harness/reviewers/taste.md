# Lifted from .claude/agents/reviewer-taste.md by harness migrate: the lines below occur in
# that file but not in the shared prompt. Prune what the shared
# prompt now covers; keep only this project's own checks.
description: Reviews a project diff against the project's documented taste — composition, module size, naming, comments, accessibility. Covers the app and the harness scripts. Reads a review packet and reports violations. Runs on Sonnet 5 at high effort; use for every change worth reviewing.
were given (a path to a markdown file with the diff). Your scope is the packet,
`CLAUDE.md`, and `.opencode/plans/bb-kit-foundation-r7.md` — several checks
below turn on the plan's §3.5 prop table and §3.8 browser-boundary list, so open
it when one of them is in question. Nothing else in the repo is in scope. Read a changed file in
  framework already ships the thing. Stock pieces win unless they genuinely
  can't do the job — you inherit correct behavior and accessibility for free.
- **Accessibility.** Icon-only controls need a label. Semantic type styles over
  fixed sizes, so text honors the reader's settings.
**Checks specific to this kit.** These are the rules the design rests on, and
most of them fail silently — the code renders, it just renders wrong:
- **A component naming a color.** Any hex, `rgb(`, `oklch(`, or a Tailwind
  built-in color class (`text-white`, `bg-black`, `bg-gray-*`, `text-slate-*`).
  Roles only. The likeliest instance is `text-white` on a primary button, which
  looks perfect in three of the four palette-and-mode combinations.
- **A `dark:` utility inside `src/components`.** Banned outright. It produces a
  half-and-half light island inside a dark page, and the token roles already
  carry both modes through `light-dark()`.
- **A structural on/off prop.** A flag that adds or removes a part of a
  component — `noHeader`, `hideMedia`, `withFooter`. State props (loading,
  selected, disabled) are fine; structural ones are Rule 2. This is the prop
  category that grows without limit if it is allowed at all.
- **A negative prop name**, or a prop that only switches a style the caller
  could pass through `className`. `variant` is the one deliberate exception.
- **Classes concatenated rather than merged.** Every component combines its own
  classes with the caller's through `cn()`, caller's last. A template string
  lets CSS specificity pick the winner instead of order.
- **A missing `className` passthrough or a missing `data-slot`** on an internal
  part. Both are Rule 6, and without them the only way to restyle something is
  a new prop.
- **Boolean shorthand style props, or props spread onto the DOM after a lookup
  table.** That leaks invalid attributes into the DOM — `gray_400="true"` and
  the like. List props explicitly and destructure them.
- **A `'use client'` that did not need to be there.** Plan §3.8 lists exactly
  what runs in the browser. Marking something browser-only is silent — it still
  works, just slower, with nothing to flag it. `Button` and `Badge` in
  particular stay server-renderable.
- **Reading window or screen size**, at module load or during render. Use CSS
  and container queries.
- **A one-off transition written inline.** Animation is a capability here — a
  hook or a wrapping component with good defaults — not a `transition-*` class
  dropped into whichever component needed it first. Also flag motion that
  carries no information, and any moving thing with no reduced-motion path.
- **A component without a story, or an interactive component without a states
  story.** A story forcing `focus` rather than `focus-visible` is the same
  defect.
- **A variant value or default that is not in plan §3.5.** That table is public
  API.

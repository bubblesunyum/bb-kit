# Lifted from .claude/agents/reviewer-design.md by harness migrate: the lines below occur in
# that file but not in the shared prompt. Prune what the shared
# prompt now covers; keep only this project's own checks.
effort: low
still ship a card with its text cut off — that has happened here, and both
  and against what the app already does.
  The look: a tinted near-grey page with white cards, one green brand hue
  (forest teal, around hue 170) and greys built at that same hue so they sit
  with it. Corners 0.5rem base. Shadows are faint — `shadow-xs` on a raised
  card — because the tinted page is already doing the separating. Spacing runs
  on Tailwind's scale with an 8px rhythm. Focus is a 2px outline in its own
  ring color, offset 2px, never a filled halo. Drift here looks like: a pure
  white page, a grey with no green in it, a second corner radius, a heavier
  shadow, or an accent that is not the primary.
- **All four combinations.** This kit has two palettes across two modes, and
  the second palette is deliberately clashing and inverted — its light mode has
  a *dark* page. It exists to catch a component that assumed the page was pale
  or the primary was dark. Captures showing only one combination leave a
  visual change unverified, and saying so is a finding.
- **Every surface it ships to.** Where the same screen renders on more than one
  platform or size class, the captures should be recognisably the same design,
  differing only where the platform demands it. A change verified on one and not
  the other is worth flagging.
out because they're the two that have actually shipped here.
It's the same away from CSS: a `List` row wants its insets on the row's content,
not on the list. And the same reasoning covers a bar, a section, or a menu —

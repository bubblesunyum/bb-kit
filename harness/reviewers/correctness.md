# Lifted from .claude/agents/reviewer-correctness.md by harness migrate: the lines below occur in
# that file but not in the shared prompt. Prune what the shared
# prompt now covers; keep only this project's own checks.
effort: low
diff). `CLAUDE.md` is the standard, and `.opencode/plans/bb-kit-foundation-r7.md`
is the spec — the traps below cite its sections, so open it when a finding turns
on one. Read changed files in full when you need surrounding context; use Grep
to find call-sites of anything the change alters. Don't audit code the diff didn't
  in a closure, an effect with a wrong or missing dependency array, setup work
  that re-runs on every render or never runs at all.
- **Async correctness.** Missing awaits, unhandled cancellation, races between a
  refresh and a user action, work that assumes ordering it doesn't have.
- **The build itself.** A new file that nothing exports or imports, a registry
  entry that names a path the file does not live at. If the diff adds files,
  check they are actually reachable.
**The traps this project actually hits.** The generic list above still applies;
these are the ones with a track record here. Add to this list as you find them —
a specific trap is worth ten generic ones.
- **Theme changes that silently do nothing.** Tokens outside `@theme inline`
  freeze at build time. A `:root` rule without `:not([data-mode])` ties mode
  switching to stylesheet order. A missing `color-scheme: light dark` makes
  every unattributed subtree render light. None of these error; they just come
  out wrong in one of four combinations.
- **A palette that claims to pass §4.6 and does not.** Contrast numbers must
  come from running the check function, never transcribed from a table. A
  near-miss is the likely shape — a border a hundredth under its floor.
  Lowering a threshold to make a color pass is the bug, not the fix.
- **Contrast checked in one mode only.** Every pair has to clear in both modes
  and both palettes. The clashing palette inverts — light mode has a *dark*
  page — so anything assuming "light mode means pale background" breaks there
  and nowhere else.
- **Server/browser boundary.** A `'use client'` spreads through imports. Check
  whether `@radix-ui/react-slot` ships one — if it does, `Card`, `ListItem`
  and `CardLink` are quietly in the browser and §3.8 is false.
- **Nested interactive elements.** `CardLink` stretches a pseudo-element over
  the whole card. An anchor wrapping a card that also contains tag badges is
  invalid markup, and every post card has tags.
- **Unicode in the filter.** Text search decomposes, strips combining marks,
  **then recomposes**. Skipping the recompose splits Korean syllables and
  matches nothing — it passes every ASCII test.
- **Filter ordering and edge cases.** Tags order by count then alphabetically;
  a currently-selected tag is never disabled; output preserves input order;
  duplicate tags on one item count once. Each of these is invisible by eye.
- **`List` state precedence:** error before loading, loading before empty,
  empty only when `items` is empty — and the header stays and the height holds
  while loading. An early return in the loading branch drops both.
- **Stale generated files.** The token CSS is generated from the palette
  TypeScript. Edit the palette, forget the build, and everything compiles with
  the old colors.
has no test suite and gets exercised by being run, so read it the harder way.
You may run `scripts/verify.sh --quick` to check the tree builds. Don't run the

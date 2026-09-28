# Recovered from scripts/verify.sh by the harness: this project's own gate steps,
# moved here so the base file could converge. Edit freely — the harness
# installs this file once and never compares or overwrites it.

# `npm run` on a missing script exits non-zero, which would read as a real
# failure. Ask package.json what it actually has.
has_script() { node -e "process.exit(require('./package.json').scripts?.['$1']?0:1)" 2>/dev/null; }

# Build before typecheck, not after. tsconfig includes .next/types and
# next-env.d.ts, both of which `next build` generates — so on a clean checkout
# or a cleared .next the typecheck fails on missing generated types and reports
# a toolchain gap as if it were the change's fault.
has_script build && step "build" npm run build
has_script typecheck && step "typecheck" npm run typecheck

if [ "$mode" != "--quick" ]; then
  has_script test && step "tests" npm test -- --run

  # "ok" alone can't tell a green suite from one that ran nothing. Vitest
  # prints "Tests  N passed"; repoint this if the runner changes.
  if [ -f "$LOGS/tests.log" ]; then
    grep -oE "Tests[[:space:]]+[0-9]+ passed[^)]*" "$LOGS/tests.log" | tail -1 | sed -e 's/^/        /'
    fi
fi

if [ "$mode" = "--full" ]; then
  # The slow half: Storybook has to actually build, because it is the only
  # surface the owner of this kit ever sees — a kit whose Storybook is broken
  # has shipped nothing. Playwright screenshots join this once components
  # settle (plan §7.4).
  has_script build-storybook && step "storybook" npm run build-storybook

  # axe over every story in all four palette-and-mode combinations. Reads the
  # static build the step above just made, so it goes after it — and it is here
  # rather than in the default run because it needs that build.
  step "a11y" node scripts/a11y.mjs

  has_script "test:e2e" && step "e2e" npm run test:e2e
fi

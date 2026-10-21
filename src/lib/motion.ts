/**
 * The kit's motion, with the reduced-motion counterpart attached. A
 * `transition-*` utility stills through `motion-reduce:transition-none`; an
 * `animate-*` keyframe stops through `motion-reduce:animate-none`.
 *
 * Both arrive as a CSS class rather than a JS media-query hook, so callers
 * stay server-renderable. Durations stay inline per call site — there is no
 * duration scale here, the way there is no second spacing scale. Every
 * transition and keyframe in the kit goes through one of these, so a bare
 * motion class without its counterpart is unwritable; motion.test.ts holds
 * that line over every component source.
 */

/** A `transition-*` bundle with its reduced-motion counterpart attached.
 *
 * `scope` is the `[&…]:` prefix when the transition lives on another element:
 * a bare `motion-reduce:transition-none` stills only the caller, so an
 * svg-scoped transition would keep moving for reduced-motion readers. Passing
 * the same prefix puts the counterpart on the svg with the transition. */
export function transitionMotion(base: string, scope = ""): string {
  return `${base} ${scope}motion-reduce:transition-none`
}

/** An `animate-*` keyframe bundle with its reduced-motion counterpart attached. */
export function animateMotion(base: string): string {
  return `${base} motion-reduce:animate-none`
}

import { readdirSync, readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"

import { animateMotion, transitionMotion } from "./motion"

describe("transitionMotion", () => {
  test("it appends the transition counterpart and nothing else", () => {
    expect(transitionMotion("transition-[width] duration-200 ease-standard")).toBe(
      "transition-[width] duration-200 ease-standard motion-reduce:transition-none",
    )
  })

  test("a scope prefixes the counterpart, landing it where the transition lives", () => {
    expect(
      transitionMotion("[&_svg]:transition-transform [&_svg]:duration-120", "[&_svg]:"),
    ).toBe("[&_svg]:transition-transform [&_svg]:duration-120 [&_svg]:motion-reduce:transition-none")
  })
})

describe("animateMotion", () => {
  test("it appends the keyframe counterpart and nothing else", () => {
    expect(animateMotion("animate-pulse")).toBe("animate-pulse motion-reduce:animate-none")
  })
})

// A bare transition without its reduced-motion counterpart is unwritable:
// every motion token in the component sources must live inside a helper
// call, which always attaches the counterpart. Anything hand-written outside
// one fails here.
const CALL = /(transitionMotion|animateMotion)\(\s*"([^"]*)"\s*(?:,\s*(?:"([^"]*)")?\s*)?\)/g

type HelperCall = {
  name: "transitionMotion" | "animateMotion"
  base: string
  scope: string
}

function componentSources(): string[] {
  return readdirSync("src/components")
    .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx") && !file.endsWith(".stories.tsx"))
    .sort()
}

function helperCalls(source: string): HelperCall[] {
  return [...source.matchAll(CALL)].map((match) => ({
    name: match[1] as HelperCall["name"],
    base: match[2],
    scope: match[3] ?? "",
  }))
}

test("every motion token in the component sources goes through the primitive", () => {
  for (const file of componentSources()) {
    const source = readFileSync(`src/components/${file}`, "utf8")

    // The counterpart always comes from the helper, never written raw.
    for (const call of helperCalls(source)) {
      expect(call.base, `${file}: helper arg`).not.toMatch(/motion-reduce:/)
      expect(call.base, `${file}: helper arg`).toMatch(/transition-|animate-|duration-|\[transition:/)
    }

    expect(stripped(source), file).not.toMatch(/transition-|animate-|motion-reduce:|duration-|ease-standard|\[transition:/)
  }
})

// The counterpart must land where the motion lives: an `[&…]:`-scoped
// transition moves the property onto another element, so a bare counterpart
// on the caller stills nothing. Rebuilding each call's output through the
// real helper keeps this on the classes shipped, not the strings written.
test("every helper output guards the scope its motion lives on", () => {
  for (const file of componentSources()) {
    const source = readFileSync(`src/components/${file}`, "utf8")

    for (const call of helperCalls(source)) {
      const output =
        call.name === "transitionMotion"
          ? transitionMotion(call.base, call.scope)
          : animateMotion(call.base)
      const kind = call.name === "transitionMotion" ? "transition-none" : "animate-none"
      const { scopes, bare } = motionScopes(call.base)

      for (const scope of scopes) {
        expect(output, `${file}: ${scope} motion needs ${scope}motion-reduce:${kind}`).toContain(
          `${scope}motion-reduce:${kind}`,
        )
      }

      if (bare) {
        expect(output, `${file}: unscoped motion needs a bare motion-reduce counterpart`).toMatch(
          /(^|\s)motion-reduce:(transition-none|animate-none)($|\s)/,
        )
      }
    }
  }
})

function motionScopes(base: string): { scopes: string[]; bare: boolean } {
  const scopes = new Set<string>()
  let bare = false
  for (const token of base.split(/\s+/)) {
    if (!/transition-|animate-|duration-|\[transition:/.test(token)) continue
    // Only `[…]:` arbitrary variants move the property onto another element,
    // which a bare counterpart would miss. Named state variants (data-,
    // group-, hover:) keep the property on the same element, where the bare
    // counterpart already lands.
    const scoped = token.match(/^((?:\[[^\]]+\]:)+)/)
    if (scoped) scopes.add(scoped[1])
    else bare = true
  }
  return { scopes: [...scopes], bare }
}

function stripped(source: string): string {
  return source
    .replace(CALL, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, ""))
    .join("\n")
}

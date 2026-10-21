import { fireEvent, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import type { RefObject } from "react"

import { useLiftGeometry } from "./use-lift-geometry"

const CHILD_RECT = {
  x: 40,
  y: 40,
  width: 83,
  height: 40,
  top: 40,
  left: 40,
  right: 123,
  bottom: 80,
  toJSON: () => ({}),
} as DOMRect

/* Chromium reports a zero rect for a `display: contents` box — the shape that
   sent the lift to the viewport corner. */
const ZERO_RECT = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  toJSON: () => ({}),
} as DOMRect

let anchor: HTMLSpanElement
let anchorRef: RefObject<HTMLSpanElement | null>

beforeEach(() => {
  anchor = document.createElement("span")
  const child = document.createElement("button")
  anchor.appendChild(child)
  document.body.appendChild(anchor)
  anchorRef = { current: anchor }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this === anchor ? ZERO_RECT : CHILD_RECT
  })
})

afterEach(() => {
  anchor.remove()
  vi.restoreAllMocks()
})

describe("useLiftGeometry", () => {
  test("it is null while closed", () => {
    const { result } = renderHook(() => useLiftGeometry(anchorRef, false))

    expect(result.current).toBeNull()
  })

  test("it measures the trigger child, never the display:contents anchor", () => {
    const { result } = renderHook(() => useLiftGeometry(anchorRef, true))

    expect(result.current).toEqual({ top: 40, left: 40, width: 83, height: 40 })
  })

  test("it unions several children", () => {
    const second = document.createElement("button")
    anchor.appendChild(second)
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this === anchor) return ZERO_RECT
      if (this === second)
        return { ...CHILD_RECT, left: 200, right: 283, x: 200, top: 100, bottom: 140, y: 100 }
      return CHILD_RECT
    })

    const { result } = renderHook(() => useLiftGeometry(anchorRef, true))

    expect(result.current).toEqual({ top: 40, left: 40, width: 243, height: 100 })
  })

  test("it re-measures on scroll and resize", () => {
    const { result } = renderHook(() => useLiftGeometry(anchorRef, true))
    expect(result.current).toEqual({ top: 40, left: 40, width: 83, height: 40 })

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this === anchor
        ? ZERO_RECT
        : { ...CHILD_RECT, top: 300, left: 50, right: 133, bottom: 340, y: 300, x: 50 }
    })
    fireEvent.scroll(window)
    expect(result.current).toEqual({ top: 300, left: 50, width: 83, height: 40 })

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this === anchor
        ? ZERO_RECT
        : { ...CHILD_RECT, top: 10, left: 10, right: 93, bottom: 50, y: 10, x: 10 }
    })
    fireEvent.resize(window)
    expect(result.current).toEqual({ top: 10, left: 10, width: 83, height: 40 })
  })
})

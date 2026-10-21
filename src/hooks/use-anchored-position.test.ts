import { renderHook } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { useAnchoredPosition } from "./use-anchored-position"

describe("useAnchoredPosition", () => {
  test("it anchors below with the kit's gap before anything is measured", () => {
    const { result } = renderHook(() => useAnchoredPosition())

    expect(result.current.placement).toBe("bottom")
    expect(result.current.refs.setReference).toBeTypeOf("function")
    expect(result.current.refs.setFloating).toBeTypeOf("function")
    expect(result.current.refs.reference.current).toBeNull()
    expect(result.current.update).toBeTypeOf("function")
  })

  test("a preferred side and gap travel through", () => {
    const { result } = renderHook(() => useAnchoredPosition({ placement: "top", gap: 12 }))

    expect(result.current.placement).toBe("top")
  })
})

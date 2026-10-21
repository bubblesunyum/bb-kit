import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "jest-axe"
import { describe, expect, test, vi } from "vitest"

import { EmptyState } from "./empty-state"
import { GroupedList, type GroupedListGroup } from "./grouped-list"
import { Text } from "./text"

describe("what a GroupedList renders", () => {
  test("a search head over grouped rows", () => {
    renderList()

    expect(screen.getByRole("searchbox")).toBeInTheDocument()
    expect(screen.getByText("Dimensions")).toBeInTheDocument()
    expect(screen.getByText("Measures")).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(5)
  })

  test("rows are real list items carrying a data-slot", () => {
    renderList()

    const row = screen.getAllByRole("listitem")[0]
    expect(row).toHaveAttribute("data-slot", "list-item")
    expect(row).toHaveTextContent("column name")
  })

  test("every part carries a data-slot", () => {
    const { container } = renderList()

    for (const slot of [
      "grouped-list",
      "grouped-list-search",
      "grouped-list-count",
      "grouped-list-scroll",
      "grouped-list-group",
      "grouped-list-heading",
    ]) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument()
    }
  })

  test("it passes className through and the caller wins", () => {
    const { container } = renderList({ className: "extra" })

    expect(container.querySelector('[data-slot="grouped-list"]')).toHaveClass("extra")
  })

  test("it has no accessibility violations", async () => {
    const { container } = renderList()

    expect(await axe(container)).toHaveNoViolations()
  })
})

describe("the caller owns the query", () => {
  test("typing asks for the new query and shows the one it is given", async () => {
    const onQueryChange = vi.fn()
    renderList({ onQueryChange })

    await userEvent.type(screen.getByRole("searchbox"), "d")

    expect(onQueryChange).toHaveBeenCalledWith("d")
    expect(screen.getByRole("searchbox")).toHaveValue("")
  })

  test("filtering waits for the typing to stop", () => {
    vi.useFakeTimers()
    try {
      const { rerender } = renderList()
      expect(screen.getAllByRole("listitem")).toHaveLength(5)

      rerender(list({ query: "revenue" }))
      expect(screen.getAllByRole("listitem")).toHaveLength(5)

      act(() => void vi.advanceTimersByTime(200))
      expect(screen.getAllByRole("listitem")).toHaveLength(1)
      expect(screen.queryByText("Dimensions")).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test("the first render filters immediately, without waiting", () => {
    renderList({ query: "revenue" })

    expect(screen.getAllByRole("listitem")).toHaveLength(1)
  })

  test("an out-of-order multi-token query hides non-matching rows and emptied groups", () => {
    renderList({ query: "name col" })

    expect(screen.getByText("column name")).toBeInTheDocument()
    expect(screen.queryByText("event date")).not.toBeInTheDocument()
    expect(screen.queryByText("Measures")).not.toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("1 result")
  })

  test("filtering never re-sorts the rows", () => {
    renderList({ query: "dimension" })

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "column name",
      "event date",
      "region",
    ])
  })
})

describe("the result count", () => {
  test("it is computed from the rows on screen, and announced", () => {
    renderList()

    const count = screen.getByRole("status")
    expect(count).toHaveTextContent("5 results")
  })

  test("singular, and none", () => {
    vi.useFakeTimers()
    try {
      const { rerender } = renderList({ query: "revenue" })
      expect(screen.getByRole("status")).toHaveTextContent("1 result")

      rerender(list({ query: "zzz" }))
      act(() => void vi.advanceTimersByTime(200))
      expect(screen.getByRole("status")).toHaveTextContent("0 results")
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("arrow-key navigation", () => {
  test("down from the field walks into the rows, up from the first row walks back out", () => {
    renderList()
    const search = screen.getByRole("searchbox")
    search.focus()

    fireEvent.keyDown(search, { key: "ArrowDown" })
    expect(row("column name")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" })
    expect(search).toHaveFocus()
  })

  test("arrows walk through visible rows only, with Home and End", () => {
    renderList({ query: "name" })
    const search = screen.getByRole("searchbox")
    search.focus()

    fireEvent.keyDown(search, { key: "ArrowDown" })
    expect(row("column name")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" })
    expect(row("name count")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" })
    expect(row("name count")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" })
    expect(row("column name")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "End" })
    expect(row("name count")).toHaveFocus()

    fireEvent.keyDown(document.activeElement!, { key: "Home" })
    expect(row("column name")).toHaveFocus()
  })

  test("Home and End in the field stay in the field, on no row", () => {
    renderList()
    const search = screen.getByRole("searchbox")
    search.focus()

    fireEvent.keyDown(search, { key: "Home" })
    expect(search).toHaveFocus()
    expect(row("column name")).not.toHaveFocus()

    fireEvent.keyDown(search, { key: "End" })
    expect(search).toHaveFocus()
    expect(row("total revenue")).not.toHaveFocus()
  })

  test("a row filtered away from under the keyboard parks focus in the search field", () => {
    vi.useFakeTimers()
    try {
      const { rerender } = renderList()
      row("event date").focus()
      expect(row("event date")).toHaveFocus()

      rerender(list({ query: "zzz" }))
      act(() => void vi.advanceTimersByTime(200))

      expect(screen.getByRole("searchbox")).toHaveFocus()
    } finally {
      vi.useRealTimers()
    }
  })

  test("a surviving row keeps focus when the list narrows around it", () => {
    vi.useFakeTimers()
    try {
      const { rerender } = renderList()
      row("total revenue").focus()

      rerender(list({ query: "revenue" }))
      act(() => void vi.advanceTimersByTime(200))

      expect(row("total revenue")).toHaveFocus()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("the states", () => {
  test("loading keeps the search head and shows placeholder rows", () => {
    renderList({ loading: true, query: "revenue" })

    expect(screen.getByRole("searchbox")).toBeInTheDocument()
    expect(screen.getByRole("searchbox")).toHaveValue("revenue")
    expect(document.querySelector('[data-slot="grouped-list-scroll"]')).toHaveAttribute(
      "aria-busy",
      "true",
    )
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(0)
  })

  test("no matches shows the empty state, not empty groups", () => {
    renderList({ query: "zzz" })

    expect(screen.getByText("No results")).toBeInTheDocument()
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument()
  })

  test("a caller empty state wins over the default", () => {
    renderList({ query: "zzz", empty: <EmptyState title="Nothing, sorry" /> })

    expect(screen.getByText("Nothing, sorry")).toBeInTheDocument()
    expect(screen.queryByText("No results")).not.toBeInTheDocument()
  })
})

function row(name: string): HTMLElement {
  const item = screen.getByText(name).closest("li")
  if (!item) throw new Error(`no row for ${name}`)
  return item
}

function renderList(props: Partial<Parameters<typeof GroupedList<Field>>[0]> = {}) {
  return render(list(props))
}

function list(props: Partial<Parameters<typeof GroupedList<Field>>[0]> = {}) {
  return (
    <GroupedList
      groups={GROUPS}
      query=""
      onQueryChange={() => {}}
      getSearchText={SEARCH}
      getKey={(field) => field.name}
      renderItem={(field) => <Text>{field.name}</Text>}
      {...props}
    />
  )
}

type Field = { name: string; kind: string }

function field(name: string, kind = "dimension"): Field {
  return { name, kind }
}

function group(title: string, ...names: string[]): GroupedListGroup<Field> {
  return { title, items: names.map((name) => field(name, title === "Measures" ? "measure" : "dimension")) }
}

const GROUPS: readonly GroupedListGroup<Field>[] = [
  group("Dimensions", "column name", "event date", "region"),
  group("Measures", "name count", "total revenue"),
]

// Hoisted, as the component asks: written inline it would be a new function
// every render and the memo would refilter every time.
const SEARCH = (field: Field) => `${field.name} ${field.kind}`

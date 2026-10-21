"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import type { ComponentProps, Key, KeyboardEvent, ReactNode } from "react"

import { useDelayedValue } from "@/hooks/use-delayed-value"
import { normalizeText } from "@/lib/filtering"

import { EmptyState } from "./empty-state"
import { ListItem } from "./list-item"
import { SearchField } from "./search-field"
import { Skeleton } from "./skeleton"
import { VStack } from "./stack"
import { Text } from "./text"

/**
 * A search head over a scrolling list of grouped rows. Non-matching rows hide,
 * and a group whose rows all hid hides too.
 *
 * It holds the filtering but not the query. `query` and `onQueryChange` are
 * the caller's — the SearchField reason: the field stays immediate while only
 * the filtering waits for the typing to stop, through `useDelayedValue`.
 *
 * Filtering here is `useDelayedValue` plus `matchesQuery`, deliberately not
 * `useFilteredItems`: that hook's text path is the single-substring match this
 * component exists to replace (fusebox's `includes` fails "name col" against a
 * row reading "col name" — the terms must be adjacent and in order). The shape
 * is the same — only the text is delayed, the input never is, accessors
 * hoisted — with the predicate corrected to every-token matching. Its module
 * is owned by another worker, so the fix lives here rather than in the hook.
 *
 * This is not a listbox. It holds no selection — no value, no `aria-selected`
 * — so `listbox`/`option` roles would promise a contract it does not keep.
 * Arrow keys move DOM focus between visible rows (roving tabindex), they do
 * not move a selection. A picker that selects composes this with its own
 * option roles and selection state.
 *
 * When the focused row is filtered away, focus parks in the search field: the
 * row had DOM focus and unmounted, which drops focus to the body, and the
 * field is the control the reader was just driving. If focus was anywhere
 * else meaningful — still in the input, or on a surviving row — it stays put.
 *
 * No virtualization: every matching row renders. That is the right trade to a
 * few hundred simple rows; past that, or when rows get heavy, reach for a
 * virtualized list instead of growing this one.
 */
export function GroupedList<T>({
  groups,
  query,
  onQueryChange,
  getSearchText = defaultSearchText,
  renderItem,
  getKey,
  loading = false,
  empty,
  className,
  onKeyDown,
  ...props
}: GroupedListProps<T>) {
  /* Only the text is delayed. The caller's field value is never touched, so
     typing stays immediate while the rows wait for it to stop. */
  const delayed = useDelayedValue(query)

  /* Hoist the accessors — a module constant or a stable reference. Written
     inline they are new functions on every render and the memo below refilters
     every time, which is the per-keystroke re-render this delay exists to
     stop. */
  const sections = useMemo(
    () => toSections(groups, delayed, getSearchText, getKey),
    [groups, delayed, getSearchText, getKey],
  )
  const rows = useMemo(() => sections.flatMap((section) => section.rows), [sections])

  /* The count is computed from the same delayed rows on screen, never handed
     in — a count prop would run a keystroke ahead of the list it describes. */
  const matchCount = rows.length

  /* Roving tabindex for the rows area: one tab stop, arrows do the rest. */
  const roving = useRovingRows(
    rows.map((row) => row.key),
    onKeyDown,
  )

  return (
    <VStack
      gap={3}
      {...props}
      ref={roving.rootRef}
      data-slot="grouped-list"
      className={className}
      onKeyDown={roving.handleKeyDown}
    >
      <div ref={roving.searchRef} data-slot="grouped-list-search">
        <SearchField value={query} onValueChange={onQueryChange} />
      </div>

      <Text data-slot="grouped-list-count" role="status" size="sm" tone="quiet">
        {matchCount === 1 ? "1 result" : `${matchCount} results`}
      </Text>

      <div
        data-slot="grouped-list-scroll"
        aria-busy={loading || undefined}
        className="flex max-h-80 flex-col gap-4 overflow-y-auto overscroll-contain"
      >
        {/* The search head stays in every state, the way List keeps its header:
            the block must not change shape while the rows arrive. */}
        {loading ? (
          <ul data-slot="grouped-list-rows">
            {PLACEHOLDERS.map((placeholder) => (
              <ListItem key={placeholder}>
                <Skeleton lines={2} />
              </ListItem>
            ))}
          </ul>
        ) : sections.length === 0 ? (
          <div data-slot="grouped-list-empty">
            {empty ?? (
              <EmptyState
                title="No results"
                description={
                  delayed.trim()
                    ? `Nothing matches "${delayed.trim()}".`
                    : "There is nothing here yet."
                }
              />
            )}
          </div>
        ) : (
          sections.map((section) => (
            <GroupSection
              key={section.key}
              title={section.title}
              rows={section.rows}
              activeKey={roving.activeKey}
              onActivate={roving.onActivate}
              renderItem={renderItem}
            />
          ))
        )}
      </div>
    </VStack>
  )
}

/**
 * Roving tabindex for the rows area: one tab stop for the whole list, arrows
 * do the rest. A tab stop per row would trap a keyboard reader in a long
 * list. Arrow keys move DOM focus between visible rows, never a selection.
 */
function useRovingRows(keys: readonly string[], onKeyDown?: ComponentProps<"div">["onKeyDown"]) {
  const [activeKey, setActiveKey] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)

  const signature = JSON.stringify(keys)

  useEffect(() => {
    if (activeKey === null) {
      if (keys.length > 0) setActiveKey(keys[0])
      return
    }
    if (keys.includes(activeKey)) return
    setActiveKey(keys[0] ?? null)
    /* The focused row unmounted, which parks focus on the body. Anywhere else
       meaningful and it stays: still typing in the field, or sitting on a row
       that survived. */
    if (document.activeElement === document.body) searchRef.current?.querySelector("input")?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `signature` stands in for `keys`.
  }, [signature])

  function rowElements(): HTMLLIElement[] {
    const root = rootRef.current
    if (!root) return []
    return [...root.querySelectorAll<HTMLLIElement>('li[data-slot="list-item"]')]
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End")
      return
    const items = rowElements()
    if (items.length === 0) return
    const input = searchRef.current?.querySelector("input")
    const atInput = document.activeElement === input
    const at = items.indexOf(document.activeElement as HTMLLIElement)
    /* Home and End stay native in the field — a single-line input moves the
       caret there, it never leaves. Only the arrows cross the boundary: Down
       walks into the rows, Up walks back out. */
    if (atInput && (event.key === "Home" || event.key === "End")) return
    if (!atInput && at === -1) return
    event.preventDefault()
    if (event.key === "ArrowDown") items[atInput ? 0 : Math.min(at + 1, items.length - 1)].focus()
    else if (event.key === "ArrowUp") {
      if (atInput || at === 0) input?.focus()
      else items[at - 1].focus()
    } else if (event.key === "Home") items[0].focus()
    else items[items.length - 1].focus()
  }

  return { activeKey, onActivate: setActiveKey, rootRef, searchRef, handleKeyDown }
}

/**
 * Every whitespace-separated token must match somewhere in the row, in any
 * order. "name col" finds "col name" — the single-substring check this
 * replaces needed the terms adjacent and in order, and failed exactly this.
 */
export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = normalizeText(query).split(/\s+/).filter((token) => token.length > 0)
  if (tokens.length === 0) return true

  const haystackText = normalizeText(haystack)
  return tokens.every((token) => haystackText.includes(token))
}

/**
 * The groups with non-matching rows dropped and emptied groups dropped too.
 * Order is preserved throughout — filtering never reorders — and a blank
 * query hands back the very array it was given, so a memo above keeps its
 * reference and skips.
 */
export function filterGroups<T>(
  groups: readonly GroupedListGroup<T>[],
  query: string,
  getSearchText: (item: T) => string,
): GroupedListGroup<T>[] {
  if (!query.trim()) return groups as GroupedListGroup<T>[]

  return groups.flatMap((group) => {
    const items = matchingItems(group.items, query, getSearchText).map(({ item }) => item)
    return items.length > 0 ? [{ ...group, items }] : []
  })
}

function GroupSection<T>({ title, rows, activeKey, onActivate, renderItem }: SectionProps<T>) {
  const headingId = useId()

  return (
    <section data-slot="grouped-list-group" aria-labelledby={headingId}>
      <Text id={headingId} data-slot="grouped-list-heading" size="sm" tone="quiet" weight="medium">
        {title}
      </Text>
      <ul data-slot="grouped-list-rows" className="mt-1 flex flex-col gap-2">
        {rows.map((row) => (
          <ListItem
            key={row.key}
            data-row-key={row.key}
            tabIndex={row.key === activeKey ? 0 : -1}
            onFocus={() => onActivate(row.key)}
            className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
          >
            {renderItem(row.item, row.index)}
          </ListItem>
        ))}
      </ul>
    </section>
  )
}

function toSections<T>(
  groups: readonly GroupedListGroup<T>[],
  query: string,
  getSearchText: (item: T) => string,
  getKey: ((item: T, index: number) => Key) | undefined,
): Section<T>[] {
  /* The original group index, not the position among the survivors: emptied
     groups drop out, and keys built on survivor positions would rename every
     row below the gap and lose the focused one. The item index is original
     for the same reason — a survivor keeps its key while the list narrows
     around it. */
  return groups.flatMap((group, groupIndex) => {
    const kept = matchingItems(group.items, query, getSearchText)
    if (kept.length === 0) return []
    return [
      {
        key: `${groupIndex}:${group.title}`,
        title: group.title,
        rows: kept.map(({ item, index }) => ({
          /* Prefixed with the group: two groups may carry the same key, and
             the active row is tracked across all of them. */
          key: `${groupIndex}:${String(getKey?.(item, index) ?? index)}`,
          item,
          index,
        })),
      },
    ]
  })
}

function matchingItems<T>(
  items: readonly T[],
  query: string,
  getSearchText: (item: T) => string,
): { item: T; index: number }[] {
  const entries = items.map((item, index) => ({ item, index }))
  if (!query.trim()) return entries
  return entries.filter(({ item }) => matchesQuery(getSearchText(item), query))
}

/* No getSearchText and text to look for means nothing can match. Silently
   keeping every row would read as a search that stopped working. */
function defaultSearchText(): string {
  return ""
}

type GroupedListProps<T> = Omit<ComponentProps<"div">, "children"> & {
  groups: readonly GroupedListGroup<T>[]
  /** The caller's, strictly controlled: the field stays immediate while only
      the filtering behind it waits. */
  query: string
  onQueryChange: (next: string) => void
  /** How a row reads to the search. Hoist it — inline it is new every render
      and the memo refilters every time. */
  getSearchText?: (item: T) => string
  /** The contents of a row, not the row itself. `GroupedList` supplies the row. */
  renderItem: (item: T, index: number) => ReactNode
  /** Falls back to the index within the group, which is wrong the moment rows
      reorder. Hoist it with the search text. */
  getKey?: (item: T, index: number) => Key
  loading?: boolean
  empty?: ReactNode
}

type SectionProps<T> = {
  title: string
  rows: SectionRow<T>[]
  activeKey: string | null
  onActivate: (key: string) => void
  renderItem: (item: T, index: number) => ReactNode
}

type Section<T> = {
  key: string
  title: string
  rows: SectionRow<T>[]
}

type SectionRow<T> = {
  key: string
  item: T
  index: number
}

export type GroupedListGroup<T> = {
  title: string
  items: readonly T[]
}

// Three, because it reads as a list rather than one thing still arriving, and
// short enough not to claim a height the real data will not fill.
const PLACEHOLDERS = [0, 1, 2]

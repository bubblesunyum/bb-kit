"use client"

import { ArrowUp } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

import { Button } from "./button"

/**
 * A question field with its send button. A real `<form>`, so Enter submits
 * without being asked.
 *
 * Browser-only, like `SearchField`. The send button reads the text to decide
 * whether it is enabled, so the text has to live where the button can see it.
 * Strictly controlled — `value` and `onValueChange` are the caller's, and
 * `value` is required rather than optional: an uncontrolled field would hold
 * text the prop never sees, and the send button, which reads the prop, would
 * stay disabled over a full field. Required, that is a compile error instead.
 *
 * The input is a plain field in this bead. The expanding input that grows
 * with its content is a sibling worker's bead; when it lands, it slots into
 * this form in place of the field here.
 */
export function ChatComposer({
  value,
  onValueChange,
  onSubmit,
  placeholder = "Ask anything",
  disabled = false,
  onChange,
  className,
  ...props
}: ChatComposerProps) {
  const empty = value.trim() === ""

  return (
    <form
      {...props}
      data-slot="chat-composer"
      onSubmit={(event) => {
        event.preventDefault()
        const question = value.trim()
        if (!question || disabled) return
        onSubmit?.(question)
      }}
      /* The ring lives on the form and follows the input's state, the way
         SearchField's does: the input wears end padding the ring would have
         to clear, so the box around it carries the ring instead. */
      className={cn(
        "relative",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus-ring",
        className,
      )}
    >
      <input
        type="text"
        data-slot="chat-composer-input"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        /* The field carries no visible label, so without this it reaches a
           screen reader as an unnamed edit box. */
        aria-label={placeholder}
        onChange={(event) => {
          onChange?.(event)
          onValueChange?.(event.target.value)
        }}
        /* One line by definition: a long question scrolls inside it rather
           than growing the box. The end padding clears the send button; the
           input owns no ring, the form above draws it. */
        className="h-11 w-full rounded-full border border-input-border bg-page pe-14 ps-4 text-base text-text placeholder:text-quiet disabled:border-disabled-surface disabled:text-disabled-text disabled:placeholder:text-disabled-text"
      />
      {/* The send is a Button, not a new primitive: filled, round, with the
         press shrink every button has. `size-9` squares it and `rounded-full`
         wins over the button's own rounding through the merge. */}
      <Button
        type="submit"
        size="sm"
        disabled={disabled || empty}
        aria-label="Send"
        data-slot="chat-composer-send"
        className="absolute end-2 top-1/2 size-9 -translate-y-1/2 rounded-full p-0"
      >
        <ArrowUp aria-hidden />
      </Button>
    </form>
  )
}

/**
 * `className` lands on the form, which is the box a caller sizes — `w-80`,
 * `max-w-md`. Everything else spreads onto the form too, where `id` and the
 * caller's own aria attributes belong; the input is labelled by the
 * placeholder and takes only the text props above.
 */
type ChatComposerProps = Omit<ComponentProps<"form">, "children" | "onSubmit"> & {
  value: string
  onValueChange?: (next: string) => void
  /** Called with the trimmed question. Empty and whitespace-only submits never arrive. */
  onSubmit?: (question: string) => void
  onChange?: ComponentProps<"input">["onChange"]
  placeholder?: string
  disabled?: boolean
}

import type { ComponentProps, ReactNode } from "react"

import { animateMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { Text } from "./text"

/**
 * The messages of a chat: questions down the right in the text colour's own
 * fill, answers down the left on the muted fill. Newest last, like the
 * thread it is — the reader's eye is already at the composer below it.
 *
 * It takes data, so like `List` it owns its states: `thinking` appends the
 * thinking bubble, and with no messages and no thinking it renders only the
 * live region itself, which collapses to nothing (there is no padding to hold
 * it open) the way fusebox's `:empty` thread hides. The region always exists,
 * so answers announced through it never arrive before the thing that
 * announces them.
 */
export function ChatThread({
  messages,
  thinking = false,
  thinkingText = "Thinking…",
  className,
  ...props
}: ChatThreadProps) {
  return (
    <div
      {...props}
      data-slot="chat-thread"
      role="log"
      className={cn("flex flex-col gap-2", className)}
    >
      {messages.map((message) =>
        message.role === "question" ? (
          <ChatQuestion key={message.id}>{message.text}</ChatQuestion>
        ) : (
          <ChatAnswer key={message.id}>{message.text}</ChatAnswer>
        ),
      )}
      {thinking ? (
        <ChatAnswer data-state="thinking" className={animateMotion("animate-pulse")}>
          <Text size="sm" tone="quiet">
            {thinkingText}
          </Text>
        </ChatAnswer>
      ) : null}
    </div>
  )
}

/**
 * The reader's message. Right-aligned on an ink fill with ground text — the
 * one bubble that inverts, so a scan finds every question first.
 */
export function ChatQuestion({ className, children, ...props }: BubbleProps) {
  return (
    <div
      {...props}
      data-slot="chat-question"
      className={cn(
        "max-w-[85%] self-end rounded-2xl bg-text px-4 py-2",
        className,
      )}
    >
      <BubbleText className="text-page">{children}</BubbleText>
    </div>
  )
}

/**
 * An answer. Left-aligned on the muted fill — the same fill answer bubbles
 * have always had, so a thread of them reads as one surface.
 */
export function ChatAnswer({ className, children, ...props }: BubbleProps) {
  return (
    <div
      {...props}
      data-slot="chat-answer"
      className={cn("max-w-full self-start rounded-2xl bg-muted px-4 py-2", className)}
    >
      <BubbleText>{children}</BubbleText>
    </div>
  )
}

/* The text inside a bubble: small, wrapping mid-word pasted URLs rather than
   pushing the panel wider, and preserving the newlines of a pasted answer.
   The ink-on-fill paint is a className from the caller, not a prop — there
   is only ever the one painted branch. */
function BubbleText({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Text size="sm" className={cn("whitespace-pre-wrap", className)}>
      {children}
    </Text>
  )
}

type ChatThreadProps = Omit<ComponentProps<"div">, "children"> & {
  /** Newest last. A question renders down the right, an answer down the left. */
  messages: readonly ChatMessage[];
  /** Appends the thinking bubble after the last message. */
  thinking?: boolean;
  /** The thinking bubble's text. It reads as thinking, never as an answer. */
  thinkingText?: string;
}

type BubbleProps = ComponentProps<"div">

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
}

export type ChatRole = "question" | "answer"

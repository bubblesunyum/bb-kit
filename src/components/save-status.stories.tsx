import { useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { useAsyncCallback } from "@/hooks/use-async-callback"
import { AWKWARD } from "@/test/awkward-content"
import { PrimaryButton } from "./button"
import { SaveStatus } from "./save-status"
import { HStack, VStack } from "./stack"
import { Span, Text } from "./text"

/**
 * Where a save stands: idle, in flight, landed, or failed. The 12px slot is
 * the component — it hangs 4px left of its host, out of flow, in every state,
 * so give the rows a little left padding for the gutter and nothing around the
 * glyph will ever move.
 *
 * No story pins a palette or a mode; the toolbar supplies both. The dot is
 * primary and the check is success, and both have to hold in the clashing
 * palette too.
 */
const meta = {
  component: SaveStatus,
  /* `status` is required on the component, so without a default here each
     story would have to declare args it does not use — they all render their
     own rows and demos instead. */
  args: {
    status: "idle",
  },
} satisfies Meta<typeof SaveStatus>

export default meta

type Story = StoryObj<typeof meta>

type Status = Parameters<typeof SaveStatus>[0]["status"]

/** The four states side by side, sharing one layout. The retry is focus-forced. */
export const AllStates: Story = {
  render: () => (
    <VStack gap={4} className="pl-5">
      <Row label="idle" status="idle" value="Display name" />
      <Row label="pending" status="pending" value="Display name" />
      <Row label="resolved" status="resolved" value="Display name" />
      <Row
        label="rejected"
        status="rejected"
        value="Display name"
        className="retry-spotlight"
        retry={<RetryButton onRetry={() => {}} />}
      />
    </VStack>
  ),
  parameters: { pseudo: { focusVisible: [".retry-spotlight button"] } },
}

/**
 * The real wiring: `status` straight off `useAsyncCallback`, retry calling
 * `run` again. Fail the next save to see the retry land in the same slot the
 * dot pulsed in.
 */
export const LiveSave: Story = {
  render: () => <LiveSaveDemo />,
}

/**
 * Interruption, choreographed: a save lands, and 100ms into the success morph
 * a second save starts. The 180ms opacity and 260ms scale restart from their
 * current frame — a visible stall, paint only. The hook already dropped the
 * stale settle (last run wins); nothing here queues.
 */
export const Interruption: Story = {
  render: () => <InterruptionDemo />,
}

/** The slot hangs left by default; Rule 6 moves it — here to the value's right. */
export const Overridden: Story = {
  render: () => (
    <VStack gap={4} className="pr-5">
      <HStack align="center" gap={3}>
        <Text tone="quiet" size="sm" className="w-24 shrink-0">
          default
        </Text>
        <span className="relative inline-flex pl-5">
          <SaveStatus status="resolved" />
          <Text>Synced</Text>
        </span>
      </HStack>
      <HStack align="center" gap={3}>
        <Text tone="quiet" size="sm" className="w-24 shrink-0">
          right side
        </Text>
        <span className="relative inline-flex">
          <SaveStatus status="resolved" className="right-auto left-full ml-1" />
          <Text>Synced</Text>
        </span>
      </HStack>
    </VStack>
  ),
}

/**
 * A wrapping value: the glyph is absolute in the gutter, so two lines of
 * title never shift it and it never shifts them — pending and failed alike.
 */
export const BesideWrappingText: Story = {
  render: () => (
    <VStack gap={4} className="max-w-xs pl-5">
      <span className="relative inline-flex">
        <SaveStatus status="pending" />
        <Text>{AWKWARD.longTitle}</Text>
      </span>
      <span className="relative inline-flex">
        <SaveStatus status="rejected">
          <RetryButton onRetry={() => {}} />
        </SaveStatus>
        <Text>{AWKWARD.longTitle}</Text>
      </span>
    </VStack>
  ),
}

function LiveSaveDemo() {
  const [failNext, setFailNext] = useState(false)
  const save = useAsyncCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200))
    if (failNext) throw new Error("could not reach the server")
    return "ok"
  })

  return (
    <VStack gap={4} className="pl-5">
      <HStack align="center" gap={3}>
        <span className="relative inline-flex">
          <SaveStatus status={save.status}>
            <RetryButton onRetry={() => void save.run()} />
          </SaveStatus>
          <Text>Display name</Text>
        </span>
        <PrimaryButton size="sm" disabled={save.status === "pending"} onClick={() => void save.run()}>
          Save
        </PrimaryButton>
      </HStack>
      <label className="inline-flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={failNext}
          onChange={(event) => setFailNext(event.target.checked)}
        />
        <Span size="sm">Fail the next save</Span>
      </label>
    </VStack>
  )
}

function InterruptionDemo() {
  const [status, setStatus] = useState<Status>("idle")
  const timers = useRef<number[]>([])
  const interrupt = () => {
    for (const id of timers.current) window.clearTimeout(id)
    timers.current = []
    setStatus("pending")
    timers.current.push(window.setTimeout(() => setStatus("resolved"), 800))
    timers.current.push(window.setTimeout(() => setStatus("pending"), 900))
    timers.current.push(window.setTimeout(() => setStatus("resolved"), 1700))
  }

  return (
    <VStack gap={4} className="pl-5">
      <Text tone="quiet" size="sm">
        A save lands at 800ms; the next starts at 900ms, 100ms into the morph.
      </Text>
      <HStack align="center" gap={3}>
        <span className="relative inline-flex">
          <SaveStatus status={status} />
          <Text>Display name</Text>
        </span>
        <PrimaryButton size="sm" onClick={interrupt}>
          Interrupt the morph
        </PrimaryButton>
      </HStack>
    </VStack>
  )
}

function Row({
  label,
  status,
  value,
  retry,
  className,
}: {
  label: string
  status: Status
  value: string
  retry?: React.ReactNode
  className?: string
}) {
  return (
    <HStack align="center" gap={3} className={className}>
      <Text tone="quiet" size="sm" className="w-24 shrink-0">
        {label}
      </Text>
      <span className="relative inline-flex">
        <SaveStatus status={status}>{retry}</SaveStatus>
        <Text>{value}</Text>
      </span>
    </HStack>
  )
}

/* The documented retry shape: a 36px quiet target, so the slot's −12px margin
   folds it exactly into the 12px glyph slot. Caller-owned, like all actions. */
function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <button
      type="button"
      aria-label="Retry save"
      onClick={onRetry}
      className="inline-grid size-9 place-items-center rounded-md text-quiet transition-colors duration-120 ease-standard motion-reduce:transition-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
    >
      <RotateCcw aria-hidden className="size-4" />
    </button>
  )
}

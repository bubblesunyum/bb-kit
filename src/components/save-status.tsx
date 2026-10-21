import type { ComponentProps, ReactNode } from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { animateMotion, transitionMotion } from "@/lib/motion"

/**
 * Where a save stands: idle, in flight, landed, or failed.
 *
 * The slot is the component: a 12px box hung out of flow, 4px left of whatever
 * hosts it (so the host carries `relative`), held in all four states. Idle
 * renders the same dot node at zero opacity, so the first save morphs rather
 * than mounts. Pending pulses the dot in primary; resolved crossfades to a
 * success check — opacity over 180ms, 0.4→1 scale over 260ms. The pulse and
 * the morph both hold still under `motion-reduce`.
 *
 * Failure shows nothing of its own: the retry action is a child the caller
 * passes, pulled into the same slot by a −12px margin — so size it to a 36px
 * touch target and its footprint stays 12px. The failure *layout* (attempted
 * value in danger ink beside the previous value) is not this component; that
 * is an editable data-grid cell.
 *
 * Interruption: the component keeps no transition state and renders whatever
 * status it is given each render, so a second save starting mid-morph restarts
 * the 180/260ms pair from its current frame — a visible stall, paint only.
 * `useAsyncCallback` already drops the stale settle (last run wins); nothing
 * here needs to queue.
 */
export function SaveStatus({ status, className, children, ...props }: SaveStatusProps) {
  return (
    <span
      {...props}
      data-slot="save-status"
      className={cn(
        "pointer-events-none absolute top-1/2 right-full mr-1 grid size-3 -translate-y-1/2 place-items-center [&>*]:col-start-1 [&>*]:row-start-1",
        className,
      )}
    >
      <span
        data-slot="save-status-dot"
        aria-hidden="true"
        className={cn(
          "size-3 rounded-full bg-primary",
          MORPH,
          status === "pending"
            ? cn("scale-100 opacity-100", animateMotion("animate-pulse"))
            : "scale-40 opacity-0",
        )}
      />
      <Check
        data-slot="save-status-check"
        aria-hidden="true"
        className={cn(
          "size-3 text-success",
          MORPH,
          status === "resolved" ? "scale-100 opacity-100" : "scale-40 opacity-0",
        )}
      />
      {status === "rejected" && (
        <span data-slot="save-status-retry" className="pointer-events-auto -m-3">
          {children}
        </span>
      )}
      <span role="status" className="sr-only">
        {LIVE_TEXT[status]}
      </span>
    </span>
  )
}

const MORPH = transitionMotion(
  "[transition:opacity_180ms_var(--ease-standard),scale_260ms_var(--ease-standard)]",
)

type SaveStatusProps = ComponentProps<"span"> & {
  /**
   * The save's state — the same four words `useAsyncCallback` reports, read
   * straight off it. The hook keeps the only copy; this component never
   * reshapes its API.
   */
  status: SaveStatusStatus
  /**
   * The retry action, shown only on failure. Size it to a 36px touch target:
   * the slot's −12px margin folds exactly that into the 12px glyph slot.
   */
  children?: ReactNode
}

type SaveStatusStatus = "idle" | "pending" | "resolved" | "rejected"

const LIVE_TEXT: Record<SaveStatusStatus, string | undefined> = {
  idle: undefined,
  pending: "Saving…",
  resolved: "Saved",
  rejected: "Save failed",
}

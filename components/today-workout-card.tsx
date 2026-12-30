"use client"

import type { ICalEvent } from "@/lib/types"

function cleanDesc(summary: string, description?: string | null): string | undefined {
  if (!description) return undefined
  return description
    .replace(/^Workout:\s*/i, "")
    .replace(new RegExp(`^${summary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "")
    .replace(/\bPlanned:\s*\d+(?:\.\d+)?\s*mi\b\s*[·\n]?\s*/gi, "")
    .trim() || undefined
}

interface TodayWorkoutCardProps {
  events: ICalEvent[]
  isLoading: boolean
  expanded?: boolean
}

export function TodayWorkoutCard({ events, isLoading, expanded = false }: TodayWorkoutCardProps) {
  const deduped = events.filter(
    (e) =>
      !events.some(
        (other) =>
          other !== e &&
          other.summary.toLowerCase().startsWith(e.summary.toLowerCase()) &&
          other.summary.length > e.summary.length
      )
  )

  const isRest = deduped.length === 1 && /rest\s*day/i.test(deduped[0]?.summary ?? "")

  return (
    <div className="live-card live-card-pad">
      <p className="live-label mb-2 shrink-0">Today&apos;s Workout</p>

      {isLoading ? (
        <div className="space-y-2">
          <div className="live-skeleton h-6 w-44" />
          <div className="live-skeleton h-3 w-32" />
        </div>
      ) : deduped.length === 0 ? (
        <p className="text-[length:calc(15px*var(--live-scale))] font-medium text-[var(--live-dim)]">
          No planned workout
        </p>
      ) : isRest ? (
        <p className="text-[length:calc(20px*var(--live-scale))] font-semibold text-[var(--live-muted)]">
          Rest Day
        </p>
      ) : (
        <div className={expanded ? "min-h-0 flex-1 overflow-y-auto pr-1" : ""}>
          {deduped.map((e, i) => {
            const isRace = /race/i.test(e.summary)
            const desc = cleanDesc(e.summary, e.description)
            const planned = e.description?.match(/planned[:\s]+(\d+(?:\.\d+)?)\s*mi/i)
            return (
              <div key={i} className={i > 0 ? "mt-2" : ""}>
                <p
                  className={`truncate text-[length:calc(18px*var(--live-scale))] font-bold leading-tight ${
                    isRace ? "text-[var(--live-accent)]" : "text-[var(--live-fg)]"
                  }`}
                >
                  {e.summary}
                </p>
                {planned && (
                  <p className="mt-0.5 text-[length:calc(13px*var(--live-scale))] text-[var(--live-muted)]">
                    Planned: <span className="font-mono text-[var(--live-fg)]">{planned[1]} mi</span>
                  </p>
                )}
                {desc && (
                  <p
                    className={`mt-1 whitespace-pre-line text-[length:calc(13px*var(--live-scale))] leading-relaxed text-[var(--live-muted)] ${
                      expanded ? "line-clamp-none" : "line-clamp-2"
                    }`}
                  >
                    {desc}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

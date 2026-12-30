"use client"

import { format } from "date-fns"
import type { ICalEvent } from "@/lib/types"

interface UpcomingCardProps {
  events: ICalEvent[]
  isLoading: boolean
}

function dayDiff(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00")
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86_400_000)
}

function groupByDate(events: ICalEvent[]) {
  const map = new Map<string, ICalEvent[]>()
  for (const e of events) {
    const arr = map.get(e.date) ?? []
    arr.push(e)
    map.set(e.date, arr)
  }
  return Array.from(map.entries()).map(([date, items]) => {
    const deduped = items.filter(
      (e) =>
        !items.some(
          (other) =>
            other !== e &&
            other.summary.toLowerCase().startsWith(e.summary.toLowerCase()) &&
            other.summary.length > e.summary.length
        )
    )
    return { date, items: deduped }
  })
}

function formatEventDate(dateStr: string): string {
  const diff = dayDiff(dateStr)
  if (diff === 0) return "Today"
  if (diff === 1) return "Tomorrow"
  return format(new Date(dateStr + "T00:00:00"), "EEE, MMM d")
}

export function UpcomingCard({ events, isLoading }: UpcomingCardProps) {
  return (
    <div className="live-card live-card-pad">
      <p className="live-label mb-3 shrink-0">Upcoming</p>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-1">
              <div className="live-skeleton h-3 w-16" />
              <div className="live-skeleton h-4 w-40" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">
          No upcoming workouts
        </p>
      ) : (
        <div className="min-h-0 space-y-[calc(16px*var(--live-scale))] overflow-y-auto pr-1">
          {groupByDate(events).map(({ date, items }) => (
            <div key={date}>
              <p className="mb-[calc(6px*var(--live-scale))] text-[length:calc(11px*var(--live-scale))] font-semibold uppercase tracking-[0.1em] text-[var(--live-dim)]">
                {formatEventDate(date)}
              </p>
              <div className="space-y-[calc(12px*var(--live-scale))]">
                {items.map((e, i) => {
                  const isRest = /rest\s*day/i.test(e.summary)
                  const isRace = /race/i.test(e.summary)
                  const desc = e.description
                    ?.replace(/^Workout:\s*/i, "")
                    .replace(new RegExp(`^${e.summary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "")
                    .replace(/\bPlanned:\s*\d+(?:\.\d+)?\s*mi\b\s*[·\n]?\s*/gi, "")
                    .trim()
                    .replace(/\s*\n\s*/g, " · ")
                    || undefined
                  return (
                    <div key={i} className="space-y-0.5">
                      {isRest ? (
                        <p className="text-[length:calc(14px*var(--live-scale))] italic text-[var(--live-dim)]">
                          Rest day
                        </p>
                      ) : isRace ? (
                        <p className="text-[length:calc(14px*var(--live-scale))] font-medium text-[var(--live-accent)]">
                          {e.summary}
                        </p>
                      ) : (
                        <p className="text-[length:calc(14px*var(--live-scale))] font-medium text-[var(--live-fg)]">
                          {e.summary}
                        </p>
                      )}
                      {!isRest && desc && (
                        <p className="line-clamp-3 text-[length:calc(12px*var(--live-scale))] leading-relaxed text-[var(--live-muted)]">
                          {desc}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

"use client"

import { format, startOfWeek, addDays } from "date-fns"
import type { Activity, ICalEvent } from "@/lib/types"

function buildWeek(): string[] {
  const sunday = startOfWeek(new Date(), { weekStartsOn: 0 })
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(sunday, i), "yyyy-MM-dd")
  )
}

function parsePlannedMiles(description?: string): number | null {
  if (!description) return null
  const m = description.match(/planned[:\s]+(\d+(?:\.\d+)?)\s*mi/i)
  return m ? parseFloat(m[1]) : null
}

interface WeekRunsListProps {
  runs: Activity[]
  isLoading: boolean
  upcomingEvents?: ICalEvent[]
}

export function WeekRunsList({ runs, isLoading, upcomingEvents = [] }: WeekRunsListProps) {
  const totalMiles = runs.reduce((s, r) => s + r.distance_miles, 0)
  const todayStr = format(new Date(), "yyyy-MM-dd")
  const week = buildWeek()

  const byDate = new Map<string, number>()
  for (const r of runs) {
    byDate.set(r.date, (byDate.get(r.date) ?? 0) + r.distance_miles)
  }

  const weekSet = new Set(week)
  const plannedByDate = new Map<string, number>()
  for (const e of upcomingEvents) {
    if (!weekSet.has(e.date)) continue
    const mi = parsePlannedMiles(e.description)
    if (mi !== null) plannedByDate.set(e.date, (plannedByDate.get(e.date) ?? 0) + mi)
  }

  const plannedTotal = week.reduce((s, date) => {
    return byDate.has(date) ? s : s + (plannedByDate.get(date) ?? 0)
  }, 0)

  return (
    <div className="live-card px-[calc(12px*var(--live-scale))] py-[calc(12px*var(--live-scale))] sm:px-[calc(16px*var(--live-scale))]">
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <p className="live-label">This Week</p>
        <div className="flex items-center gap-3 font-mono text-[length:calc(13px*var(--live-scale))] tabular-nums">
          {plannedTotal > 0 && (
            <span className="text-[var(--live-dim)]">{plannedTotal.toFixed(1)} planned</span>
          )}
          {totalMiles > 0 && (
            <span className="font-medium text-[var(--live-accent)]">{totalMiles.toFixed(1)} mi</span>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-7 content-center gap-0.5 sm:gap-1">
        {isLoading
          ? Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="flex flex-col items-center justify-center gap-1.5 px-1 py-1">
                <div className="live-skeleton h-2.5 w-8" />
                <div className="live-skeleton h-6 w-10" />
              </div>
            ))
          : week.map((date) => {
              const mi = byDate.get(date)
              const plannedMi = !mi ? plannedByDate.get(date) : undefined
              const isToday = date === todayStr
              const isFuture = date > todayStr
              const dayLabel = format(new Date(date + "T00:00:00"), "EEE")

              return (
                <div
                  key={date}
                  className={`flex flex-col items-center justify-center border px-0.5 py-[calc(4px*var(--live-scale))] sm:px-1 ${
                    isToday
                      ? "border-[var(--live-accent-border)] bg-[var(--live-accent-soft)]"
                      : "border-transparent"
                  }`}
                >
                  <span
                    className={`text-[length:calc(13px*var(--live-scale))] font-medium ${
                      isToday
                        ? "text-[var(--live-accent)]"
                        : isFuture
                          ? "text-[var(--live-dim)]"
                          : "text-[var(--live-muted)]"
                    }`}
                  >
                    {dayLabel}
                  </span>
                  <span
                    className={`live-week-num mt-[calc(4px*var(--live-scale))] font-mono font-semibold leading-none tabular-nums ${
                      mi
                        ? "text-[var(--live-fg)]"
                        : plannedMi
                          ? "text-[var(--live-dim)]"
                          : isFuture
                            ? "text-[var(--live-faint)]"
                            : "text-[var(--live-dim)]"
                    }`}
                  >
                    {mi ? mi.toFixed(1) : plannedMi ? plannedMi.toFixed(1) : "—"}
                  </span>
                </div>
              )
            })}
      </div>
    </div>
  )
}

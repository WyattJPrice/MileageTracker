"use client"

import { useMemo } from "react"
import { TodayRunChart } from "@/components/today-run-chart"
import type { ActivityInterval, DetailedActivity } from "@/lib/types"

function formatPaceSec(paceSec: number): string {
  if (paceSec <= 0 || !Number.isFinite(paceSec)) return "—"
  const min = Math.floor(paceSec / 60)
  const sec = Math.round(paceSec % 60)
  return `${min}:${sec.toString().padStart(2, "0")}`
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return "—"
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  return `${m}:${s.toString().padStart(2, "0")}`
}

function formatPaceSecFromRun(movingTimeSec: number, distanceMiles: number): string {
  if (distanceMiles < 0.01) return "—"
  return formatPaceSec(movingTimeSec / distanceMiles)
}

interface TodayCardProps {
  runs: DetailedActivity[]
  isLoading: boolean
}

function PrimaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 px-1">
      <span className="live-label">{label}</span>
      <span className="font-mono text-[length:calc(16px*var(--live-scale))] font-semibold leading-tight tabular-nums text-[var(--live-fg)]">
        {value}
      </span>
    </div>
  )
}

function SecondaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1">
      <span className="live-label-sm">{label}</span>
      <span className="font-mono text-[length:calc(14px*var(--live-scale))] tabular-nums text-[var(--live-muted)]">
        {value}
      </span>
    </div>
  )
}

function PaceBar({ pace, minPace, maxPace }: { pace: number; minPace: number; maxPace: number }) {
  const span = maxPace - minPace
  const pct = span > 0 ? 25 + 75 * ((maxPace - pace) / span) : 60
  return (
    <div className="flex h-5 items-center">
      <div className="h-[3px] w-full bg-[var(--live-row-border)]">
        <div
          className="h-full bg-[var(--live-accent)]"
          style={{ width: `${Math.max(8, Math.min(100, pct))}%` }}
        />
      </div>
    </div>
  )
}

function SplitsTable({ intervals }: { intervals: ActivityInterval[] }) {
  const rows = useMemo(() => {
    return intervals.map((it, i) => {
      const distanceMiles = it.distance / 1609.344
      return {
        index: i + 1,
        distanceMiles,
        paceSec: distanceMiles > 0.01 ? it.moving_time / distanceMiles : 0,
        avgHr: it.average_heartrate ?? null,
      }
    })
  }, [intervals])

  if (rows.length === 0) {
    return (
      <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">
        No split data
      </p>
    )
  }

  // Under 20 splits: show HR + neon pace bar, two columns, no scrolling.
  // At 20+ splits: drop HR/bar to fit 3-4 denser columns instead.
  const showDetail = rows.length < 20
  const cols = showDetail ? 2 : rows.length <= 30 ? 3 : 4
  const rowsPerCol = Math.ceil(rows.length / cols)

  if (showDetail) {
    const paces = rows.map((r) => r.paceSec)
    const minPace = Math.min(...paces)
    const maxPace = Math.max(...paces)

    return (
      <div
        className="live-splits-grid"
        style={{
          gridTemplateRows: `repeat(${rowsPerCol}, minmax(0, 1fr))`,
        }}
      >
        {rows.map((r) => (
          <div key={r.index} className="live-split-row">
            <span className="font-mono text-[length:calc(11px*var(--live-scale))] tabular-nums text-[var(--live-faint)]">
              #{r.index}
            </span>
            <span className="font-mono text-[length:calc(11px*var(--live-scale))] tabular-nums text-[var(--live-muted)]">
              {r.distanceMiles.toFixed(2)}
            </span>
            <span className="font-mono text-[length:calc(11px*var(--live-scale))] font-semibold tabular-nums text-[var(--live-fg)]">
              {formatPaceSec(r.paceSec)}
            </span>
            <PaceBar pace={r.paceSec} minPace={minPace} maxPace={maxPace} />
            <span className="text-right font-mono text-[length:calc(11px*var(--live-scale))] tabular-nums text-[var(--live-muted)]">
              {r.avgHr ?? "—"}
            </span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div
      className="live-dense-splits"
      style={{
        gridTemplateRows: `repeat(${rowsPerCol}, minmax(0, 1fr))`,
      }}
    >
      {rows.map((r) => (
        <div
          key={r.index}
          className="flex items-center justify-between gap-2 border-b border-[var(--live-row-border)] px-1"
        >
          <span className="font-mono text-[length:calc(12px*var(--live-scale))] tabular-nums text-[var(--live-faint)]">
            #{r.index}
          </span>
          <span className="font-mono text-[length:calc(12px*var(--live-scale))] tabular-nums text-[var(--live-muted)]">
            {r.distanceMiles.toFixed(2)} mi
          </span>
          <span className="font-mono text-[length:calc(12px*var(--live-scale))] font-semibold tabular-nums text-[var(--live-fg)]">
            {formatPaceSec(r.paceSec)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function TodayCard({ runs, isLoading }: TodayCardProps) {
  const sorted = useMemo(
    () =>
      [...runs].sort((a, b) =>
        (b.start_date_local ?? b.date).localeCompare(a.start_date_local ?? a.date)
      ),
    [runs]
  )

  const hasRuns = sorted.length > 0
  const multiple = sorted.length > 1
  const primary = hasRuns ? sorted[0] : undefined

  const totalMiles = sorted.reduce((s, r) => s + r.distance_miles, 0)
  const totalSeconds = sorted.reduce((s, r) => s + r.moving_time_seconds, 0)

  const elapsed = primary?.elapsed_time ?? totalSeconds
  const moving = primary ? primary.moving_time_seconds : totalSeconds
  const avgPace = primary
    ? formatPaceSecFromRun(primary.moving_time_seconds, primary.distance_miles)
    : formatPaceSecFromRun(moving, totalMiles)
  const avgHr = primary?.average_heartrate
  const maxHr = primary?.maximum_heartrate
  const calories = primary?.calories
  const cadence = primary?.average_cadence != null ? Math.round(primary.average_cadence * 2) : null
  const stride = primary?.average_stride != null ? primary.average_stride.toFixed(2) : null

  return (
    <div className="live-card live-card-pad">
      <p className="live-label shrink-0">
        Today&apos;s Run{multiple ? "s" : ""}
      </p>

      {isLoading ? (
        <div className="flex flex-1 flex-col justify-center gap-3 py-6">
          <div className="live-skeleton h-[calc(48px*var(--live-scale))] w-40" />
          <div className="live-skeleton h-4 w-24" />
        </div>
      ) : !hasRuns ? (
        <div className="flex flex-1 items-center">
          <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">
            No run recorded yet
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Multiple runs: each run's distance, same big font, separated by a vertical line */}
          {multiple ? (
            <div className="mt-1 flex shrink-0 items-center gap-3">
              {sorted.map((r, i) => (
                <span key={r.id} className="flex items-center gap-3">
                  {i > 0 && <span className="h-9 w-px bg-[var(--live-border)]" />}
                  <span className="font-mono text-[length:calc(36px*var(--live-scale))] font-semibold leading-none tabular-nums text-[var(--live-fg)]">
                    {r.distance_miles.toFixed(2)}
                  </span>
                </span>
              ))}
              <span className="text-[length:calc(15px*var(--live-scale))] text-[var(--live-muted)]">mi</span>
            </div>
          ) : (
            /* Single run: big mileage */
            <div className="mt-1 flex shrink-0 items-baseline gap-2">
              <span className="font-mono text-[length:calc(36px*var(--live-scale))] font-semibold leading-none tabular-nums text-[var(--live-fg)]">
                {totalMiles.toFixed(2)}
              </span>
              <span className="text-[length:calc(15px*var(--live-scale))] text-[var(--live-muted)]">mi</span>
            </div>
          )}

          {/* Primary metrics row */}
          <div className="live-metrics mt-4 shrink-0">
            <PrimaryMetric label="Time" value={formatDuration(elapsed)} />
            <PrimaryMetric label="Avg Pace" value={avgPace} />
            <PrimaryMetric label="Avg HR" value={avgHr ? `${Math.round(avgHr)} bpm` : "—"} />
            <PrimaryMetric label="Calories" value={calories != null ? String(Math.round(calories)) : "—"} />
          </div>

          {/* Analytics area */}
          <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[48%_52%]">
            <div className="flex min-h-0 flex-col">
              <p className="live-label shrink-0">Heart Rate</p>
              <p className="mt-1 shrink-0 font-mono text-[length:calc(15px*var(--live-scale))] font-medium tabular-nums text-[var(--live-fg)]">
                {avgHr ? `${Math.round(avgHr)} bpm avg` : "—"}
              </p>
              <div className="mt-2 h-[180px] md:h-auto md:min-h-0 md:flex-1">
                {primary?.stream ? (
                  <TodayRunChart stream={primary.stream} maxHeartrate={maxHr} />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">
                      No heart rate data
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <p className="live-label shrink-0">
                Splits
                {primary?.intervals && primary.intervals.length > 0 && (
                  <span className="ml-1.5 text-[var(--live-dim)]">· {primary.intervals.length}</span>
                )}
              </p>
              <div className="mt-2 min-h-0 md:flex-1">
                {primary?.intervals && primary.intervals.length > 0 ? (
                  <SplitsTable intervals={primary.intervals} />
                ) : (
                  <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">
                    No split data
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Bottom secondary metrics */}
          <div className="live-secondary mt-3 shrink-0 border-t border-[var(--live-row-border)] pt-3">
            <SecondaryMetric label="Cadence" value={cadence != null ? `${cadence} spm` : "—"} />
            <SecondaryMetric label="Stride" value={stride != null ? `${stride} m` : "—"} />
            <SecondaryMetric label="Moving Time" value={formatDuration(moving)} />
            <SecondaryMetric label="Total Time" value={formatDuration(elapsed)} />
          </div>
        </div>
      )}
    </div>
  )
}

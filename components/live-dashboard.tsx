"use client"

import * as React from "react"
import { Suspense } from "react"
import { format, startOfWeek, endOfWeek, subWeeks } from "date-fns"
import { TodayCard } from "@/components/today-card"
import { TodayWorkoutCard } from "@/components/today-workout-card"
import { WeekRunsList } from "@/components/week-runs-list"
import { UpcomingCard } from "@/components/upcoming-card"
import { EightWeekChart } from "@/components/eight-week-chart"
import { DevToolbar } from "@/components/dev-toolbar"
import type { Activity, DetailedActivity, ICalEvent } from "@/lib/types"

function todayStr() {
  return format(new Date(), "yyyy-MM-dd")
}

function weekRange() {
  const now = new Date()
  const start = format(startOfWeek(now, { weekStartsOn: 0 }), "yyyy-MM-dd")
  const end = format(endOfWeek(now, { weekStartsOn: 0 }), "yyyy-MM-dd")
  return { start, end }
}

function chartRange() {
  const now = new Date()
  const thisWeekStart = startOfWeek(now, { weekStartsOn: 0 })
  const start = format(subWeeks(thisWeekStart, 7), "yyyy-MM-dd")
  const end = format(now, "yyyy-MM-dd")
  return { start, end }
}

function timeAgo(date: Date): string {
  const mins = Math.floor((Date.now() - date.getTime()) / 60_000)
  if (mins < 1) return "just now"
  if (mins === 1) return "1 min ago"
  return `${mins} min ago`
}

export function LiveDashboard() {
  const [todayRuns, setTodayRuns] = React.useState<DetailedActivity[]>([])
  const [weekRuns, setWeekRuns] = React.useState<Activity[]>([])
  const [upcoming, setUpcoming] = React.useState<ICalEvent[]>([])
  const [chartActivities, setChartActivities] = React.useState<Activity[]>([])
  const [testRuns, setTestRuns] = React.useState<DetailedActivity[]>([])
  const [isLoadingTest, setIsLoadingTest] = React.useState(false)
  const handleTestLoading = React.useCallback((loading: boolean) => setIsLoadingTest(loading), [])
  const [isLoadingToday, setIsLoadingToday] = React.useState(true)
  const [isLoadingWeek, setIsLoadingWeek] = React.useState(true)
  const [isLoadingUpcoming, setIsLoadingUpcoming] = React.useState(true)
  const [isLoadingChart, setIsLoadingChart] = React.useState(true)
  const [lastUpdated, setLastUpdated] = React.useState<Date | null>(null)

  const fetchAll = React.useCallback(async () => {
    const today = todayStr()
    const { start: weekStart, end: weekEnd } = weekRange()
    const { start: chartStart, end: chartEnd } = chartRange()

    await Promise.allSettled([
      fetch(`/api/today?date=${today}`)
        .then((r) => r.json())
        .then((d) => { setTodayRuns(d); setIsLoadingToday(false) })
        .catch(() => setIsLoadingToday(false)),

      fetch(`/api/activities?start=${weekStart}&end=${weekEnd}`)
        .then((r) => r.json())
        .then((d) => { setWeekRuns(d); setIsLoadingWeek(false) })
        .catch(() => setIsLoadingWeek(false)),

      fetch(`/api/ical?tz=${new Date().getTimezoneOffset()}`)
        .then((r) => r.json())
        .then((d) => { setUpcoming(d); setIsLoadingUpcoming(false) })
        .catch(() => setIsLoadingUpcoming(false)),

      fetch(`/api/activities?start=${chartStart}&end=${chartEnd}`)
        .then((r) => r.json())
        .then((d) => { setChartActivities(d); setIsLoadingChart(false) })
        .catch(() => setIsLoadingChart(false)),
    ])

    setLastUpdated(new Date())
  }, [])

  React.useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchAll])

  const [, forceUpdate] = React.useReducer((x: number) => x + 1, 0)
  React.useEffect(() => {
    const interval = setInterval(forceUpdate, 30_000)
    return () => clearInterval(interval)
  }, [])

  const todayWorkoutEvents = upcoming.filter((e) => e.date === todayStr())
  const upcomingEvents = upcoming.filter((e) => e.date > todayStr())

  const displayTodayRuns = testRuns.length > 0 ? testRuns : todayRuns
  const hasTodayRun = displayTodayRuns.length > 0
  const todayLoading = isLoadingToday || isLoadingTest

  // When test runs are active, inject them into the week + chart data as
  // today-dated entries so they count toward the totals and the 8-week chart.
  const displayWeekRuns = React.useMemo(() => {
    if (testRuns.length === 0) return weekRuns
    const injected = testRuns.map((r) => ({ ...r, date: todayStr() } as Activity))
    return [...injected, ...weekRuns]
  }, [testRuns, weekRuns])

  const displayChartActivities = React.useMemo(() => {
    if (testRuns.length === 0) return chartActivities
    const injected = testRuns.map((r) => ({ ...r, date: todayStr() } as Activity))
    return [...injected, ...chartActivities]
  }, [testRuns, chartActivities])

  return (
    <div className="live-dash flex min-h-[100dvh] flex-col p-[calc(16px*var(--live-scale))] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden lg:p-[calc(24px*var(--live-scale))]">
      <div className="live-shell lg:min-h-0 lg:px-[calc(16px*var(--live-scale))]">
        <header className="mb-[calc(16px*var(--live-scale))] flex shrink-0 items-center justify-between lg:mb-[calc(20px*var(--live-scale))]">
          <h1 className="text-[length:calc(18px*var(--live-scale))] font-bold tracking-tight text-[var(--live-fg)]">
            Wyatt&apos;s Training<span className="text-[var(--live-accent)]">.</span>
          </h1>
          {lastUpdated && (
            <div className="flex items-center gap-2 font-mono text-[length:calc(11px*var(--live-scale))] text-[var(--live-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--live-accent)]" />
              Updated {timeAgo(lastUpdated)}
            </div>
          )}
        </header>

        {/* Upper layout switches between two distinct designs based on whether a run is recorded today. */}

        {hasTodayRun ? (
          /* Run completed: 66/34 two-column. Today's Run is the dominant card on the left with
             This Week underneath; right column has a compact Today's Workout and tall Upcoming.
             Last 8 Weeks spans full width below. */
          <div className="flex flex-col gap-[calc(14px*var(--live-scale))] lg:min-h-0 lg:flex-1 lg:grid lg:grid-cols-[2fr_1fr] lg:gap-[calc(16px*var(--live-scale))]">
            <div className="flex flex-col gap-[calc(14px*var(--live-scale))] lg:min-h-0">
              <div className="lg:min-h-0 lg:flex-1">
                <TodayCard runs={displayTodayRuns} isLoading={todayLoading} />
              </div>
              <div className="lg:h-[calc(104px*var(--live-scale))] lg:shrink-0">
                <WeekRunsList runs={displayWeekRuns} isLoading={isLoadingWeek} upcomingEvents={upcoming} />
              </div>
            </div>

            <div className="flex flex-col gap-[calc(14px*var(--live-scale))] lg:min-h-0">
              <div className="lg:h-[calc(124px*var(--live-scale))] lg:shrink-0">
                <TodayWorkoutCard
                  events={todayWorkoutEvents}
                  isLoading={isLoadingUpcoming}
                />
              </div>
              <div className="lg:min-h-0 lg:flex-1">
                <UpcomingCard events={upcomingEvents} isLoading={isLoadingUpcoming} />
              </div>
            </div>
          </div>
        ) : (
          /* No run: 2x2 grid. Today's Run + This Week on the top row, Today's Workout + Upcoming below.
             Top row sized up, middle row (Workout + Upcoming) shrunk, Last 8 Weeks enlarged below. */
          <div className="flex flex-col gap-[calc(14px*var(--live-scale))] lg:min-h-0 lg:flex-1 lg:grid lg:grid-cols-2 lg:grid-rows-[0.45fr_1.3fr] lg:gap-[calc(14px*var(--live-scale))]">
            <div className="lg:min-h-0">
              <TodayCard runs={displayTodayRuns} isLoading={todayLoading} />
            </div>
            <div className="lg:min-h-0">
              <WeekRunsList runs={displayWeekRuns} isLoading={isLoadingWeek} upcomingEvents={upcoming} />
            </div>
            <div className="lg:min-h-0">
              <TodayWorkoutCard
                events={todayWorkoutEvents}
                isLoading={isLoadingUpcoming}
                expanded
              />
            </div>
            <div className="lg:min-h-0">
              <UpcomingCard events={upcomingEvents} isLoading={isLoadingUpcoming} />
            </div>
          </div>
        )}

        <div
          className={`mt-[calc(14px*var(--live-scale))] lg:mt-[calc(16px*var(--live-scale))] lg:shrink-0 ${
            hasTodayRun
              ? "lg:h-[calc(240px*var(--live-scale))]"
              : "lg:h-[calc(290px*var(--live-scale))]"
          }`}
        >
          <div className="live-card p-[calc(16px*var(--live-scale))]">
            <p className="live-label mb-[calc(8px*var(--live-scale))] shrink-0">
              Last 8 Weeks
            </p>
            {isLoadingChart ? (
              <div className="flex flex-1 items-center justify-center">
                <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">Loading…</p>
              </div>
            ) : (
              <div className="h-[220px] min-h-0 lg:h-auto lg:flex-1">
                <EightWeekChart activities={displayChartActivities} />
              </div>
            )}
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <DevToolbar
          testRuns={testRuns}
          onSelect={setTestRuns}
          onLoadingChange={handleTestLoading}
        />
      </Suspense>
    </div>
  )
}

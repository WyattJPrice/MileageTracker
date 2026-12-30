"use client"

import { startOfWeek, subWeeks } from "date-fns"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
} from "recharts"
import { fillWeeklyByRange } from "@/lib/utils"
import type { Activity } from "@/lib/types"

const NEON = "#00d69b"
const CARD_BG = "oklch(0.205 0 0)"

interface EightWeekChartProps {
  activities: Activity[]
}

export function EightWeekChart({ activities }: EightWeekChartProps) {
  const now = new Date()
  const range = {
    from: subWeeks(startOfWeek(now, { weekStartsOn: 0 }), 7),
    to: now,
  }
  const data = fillWeeklyByRange(activities, range)

  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-[length:calc(14px*var(--live-scale))] text-[var(--live-dim)]">No data</p>
      </div>
    )
  }

  return (
    <div className="live-chart h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 16, right: 38, top: 32, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="oklch(1 0 0 / 8%)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval="preserveStartEnd"
            minTickGap={6}
            tick={{ fill: "oklch(0.708 0 0)", fontSize: 10 }}
          />
          <YAxis
            domain={[0, 70]}
            ticks={[0, 10, 20, 30, 40, 50, 60, 70]}
            tickLine={false}
            axisLine={false}
            width={52}
            tickMargin={18}
            tick={{ fill: "oklch(0.556 0 0)", fontSize: 9 }}
          />
          <Line
            dataKey="miles"
            type="linear"
            stroke={NEON}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: NEON, stroke: CARD_BG, strokeWidth: 2 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="miles"
              position="top"
              offset={14}
              formatter={(v) => (typeof v === "number" ? v.toFixed(1) : String(v))}
              style={{
                fill: "oklch(0.985 0 0)",
                fontSize: 16,
                fontFamily: "var(--font-mono)",
                fontWeight: 600,
              }}
            />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

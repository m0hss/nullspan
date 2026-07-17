"use client"

import { useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Button } from "@/components/ui/button"
import { formatPct } from "@/lib/nullspan/format"
import type { TimeseriesPoint } from "@/lib/nullspan/types"

type ChartMode = "latency" | "cost" | "rpm" | "error"

type ModeConfig = {
  mode: ChartMode
  label: string
  dataKey: keyof TimeseriesPoint
  color: string
  title: string
  formatY?: (v: number) => string
}

const MODES: ModeConfig[] = [
  { mode: "latency", label: "LATENCY", dataKey: "latencyP95", color: "#00f0ff", title: "LATENCY P95 OVER TIME" },
  { mode: "cost",    label: "COST",    dataKey: "costUsd",     color: "#ff2a6d", title: "COST OVER TIME (USD)" },
  { mode: "rpm",     label: "RPM",     dataKey: "rpm",         color: "#fbbf24", title: "REQUESTS / MIN OVER TIME" },
  { mode: "error",   label: "ERROR",   dataKey: "errorRate",   color: "#f87171", title: "ERROR RATE OVER TIME", formatY: formatPct },
]

const chartConfig = {
  latencyP95: { label: "p95 ms", color: "#00f0ff" },
  costUsd:    { label: "USD",    color: "#ff2a6d" },
  rpm:        { label: "rpm",    color: "#fbbf24" },
  errorRate:  { label: "error%", color: "#f87171" },
} satisfies ChartConfig

type MainChartProps = {
  timeseries: TimeseriesPoint[]
}

export function MainChart({ timeseries }: MainChartProps) {
  const [mode, setMode] = useState<ChartMode>("latency")

  const activeCfg = MODES.find((m) => m.mode === mode)!

  const data = useMemo(
    () =>
      timeseries.map((p) => ({
        ...p,
        label: new Date(p.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
      })),
    [timeseries],
  )

  return (
    <Card className="bg-neutral-900 border-neutral-700">
      <CardHeader className="pb-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <CardTitle className="text-sm font-medium text-neutral-300 tracking-wider">
          {activeCfg.title}
        </CardTitle>
        <div className="flex gap-1 flex-wrap justify-start sm:justify-end">
          {MODES.map(({ mode: m, label }) => (
            <Button
              key={m}
              size="sm"
              variant="ghost"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`h-7 text-xs ${mode === m ? "bg-neutral-800" : "text-neutral-500"}`}
              style={mode === m ? { color: activeCfg.color } : undefined}
            >
              {label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-44 sm:h-56 w-full aspect-auto">
          <AreaChart data={data} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid stroke="#404040" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#737373", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
            />
            <YAxis
              tick={{ fill: "#737373", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={activeCfg.formatY}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              key={activeCfg.mode}
              type="monotone"
              dataKey={activeCfg.dataKey as string}
              stroke={activeCfg.color}
              fill={`${activeCfg.color}22`}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

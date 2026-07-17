"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { CostBreakdown } from "@/components/nullspan/cost-breakdown"
import { useOps } from "@/components/nullspan/live-ops-provider"
import { formatUsd } from "@/lib/nullspan/format"
import type { ModelHistoryPoint } from "@/lib/nullspan/types"

const chartConfig = {
  costUsd: { label: "USD", color: "#ff2a6d" },
} satisfies ChartConfig

function CostSparkline({ points }: { points: ModelHistoryPoint[] }) {
  if (points.length < 2) return <span className="text-neutral-700 text-xs">—</span>

  const W = 90
  const H = 24
  const vals = points.map((p) => p.costUsd24h)
  const min = Math.min(...vals)
  const max = Math.max(...vals)

  const pts = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * W
      const y = max === min ? H / 2 : H - ((p.costUsd24h - min) / (max - min)) * (H - 4) - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="#ff2a6d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function CostsPage() {
  const { models, timeseries, modelHistory, frames } = useOps()

  const totalCost24h = useMemo(() => models.reduce((s, m) => s + m.costUsd24h, 0), [models])

  const baselineCost = frames[0]?.timeseries[0]?.costUsd ?? timeseries[0]?.costUsd ?? 0
  const currentCost = timeseries[timeseries.length - 1]?.costUsd ?? 0
  const deltaPct = baselineCost > 0 ? ((currentCost - baselineCost) / baselineCost) * 100 : 0

  const chartData = useMemo(
    () =>
      timeseries.map((p) => ({
        ...p,
        label: new Date(p.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
      })),
    [timeseries],
  )

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-sm font-medium text-neutral-300 tracking-wider">COST & USAGE</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-4">
            <div className="text-[10px] text-neutral-500 tracking-wider mb-2">TOTAL SPEND 24H</div>
            <div className="text-2xl font-bold text-white font-mono">{formatUsd(totalCost24h)}</div>
          </CardContent>
        </Card>
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-4">
            <div className="text-[10px] text-neutral-500 tracking-wider mb-2">CURRENT SPEND RATE</div>
            <div className="text-2xl font-bold text-white font-mono">{formatUsd(currentCost)}</div>
          </CardContent>
        </Card>
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-4">
            <div className="text-[10px] text-neutral-500 tracking-wider mb-2">VS SESSION BASELINE</div>
            <div
              className={`text-2xl font-bold font-mono ${
                deltaPct > 5 ? "text-red-400" : deltaPct < -5 ? "text-cyan-400" : "text-white"
              }`}
            >
              {deltaPct >= 0 ? "+" : ""}
              {deltaPct.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-neutral-900 border-neutral-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-neutral-300 tracking-wider">SPEND OVER TIME (USD)</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-56 w-full aspect-auto">
            <AreaChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid stroke="#404040" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#737373", fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={32} />
              <YAxis tick={{ fill: "#737373", fontSize: 10 }} tickLine={false} axisLine={false} width={52} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="costUsd"
                stroke="#ff2a6d"
                fill="#ff2a6d22"
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <CostBreakdown models={models} />

      <Card className="bg-neutral-900 border-neutral-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-neutral-300 tracking-wider">COST BY MODEL</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-y border-neutral-800 text-neutral-500 tracking-wider">
                  <th className="text-left font-medium px-4 py-2">MODEL</th>
                  <th className="text-right font-medium px-4 py-2">COST 24H</th>
                  <th className="text-right font-medium px-4 py-2">TOKENS IN</th>
                  <th className="text-right font-medium px-4 py-2">TOKENS OUT</th>
                  <th className="text-right font-medium px-4 py-2">COST / 1K TOKENS</th>
                  <th className="text-right font-medium px-4 py-2">TREND</th>
                </tr>
              </thead>
              <tbody>
                {models.map((model) => {
                  const totalTokens = model.tokensIn24h + model.tokensOut24h
                  const costPer1k = totalTokens > 0 ? (model.costUsd24h / totalTokens) * 1000 : 0
                  return (
                    <tr key={model.id} className="border-b border-neutral-800">
                      <td className="px-4 py-3">
                        <Link href={`/models/${model.id}`} className="text-cyan-400 font-mono hover:underline">
                          {model.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right text-white font-mono tabular-nums">{formatUsd(model.costUsd24h)}</td>
                      <td className="px-4 py-3 text-right text-neutral-400 font-mono tabular-nums">
                        {model.tokensIn24h.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-neutral-400 font-mono tabular-nums">
                        {model.tokensOut24h.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-white font-mono tabular-nums">${costPer1k.toFixed(4)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <CostSparkline points={modelHistory[model.id] ?? []} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

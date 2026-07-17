"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Area, AreaChart, XAxis } from "recharts"
import { ArrowLeft, Bell, BellOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { SloBudgets } from "@/components/nullspan/slo-budgets"
import { useOps } from "@/components/nullspan/live-ops-provider"
import { formatPct, formatUsd } from "@/lib/nullspan/format"
import type { ModelHistoryPoint } from "@/lib/nullspan/types"

const chartConfig = {
  p95Ms: { label: "p95 ms", color: "#00f0ff" },
  errorRate: { label: "error rate", color: "#f87171" },
  rpm: { label: "rpm", color: "#fbbf24" },
  costUsd24h: { label: "cost 24h", color: "#ff2a6d" },
} satisfies ChartConfig

type ChartPoint = ModelHistoryPoint & { label: string }

function MiniHistoryChart({ data, dataKey, color }: { data: ChartPoint[]; dataKey: keyof ModelHistoryPoint; color: string }) {
  return (
    <ChartContainer config={chartConfig} className="h-32 w-full aspect-auto">
      <AreaChart data={data} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
        <XAxis dataKey="label" hide />
        <ChartTooltip content={<ChartTooltipContent hideLabel indicator="line" />} />
        <Area
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          fill={`${color}22`}
          strokeWidth={1.5}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ChartContainer>
  )
}

export default function ModelDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { models, alerts, modelHistory, muteModel, unmuteModel, acknowledgeAlert } = useOps()

  const model = models.find((m) => m.id === id)
  const history = useMemo(() => modelHistory[id] ?? [], [modelHistory, id])
  const recent = alerts.filter((a) => a.modelId === id).slice(0, 10)

  const chartData = useMemo(
    () =>
      history.map((p) => ({
        ...p,
        label: new Date(p.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
      })),
    [history],
  )

  if (!model) {
    return (
      <div className="p-6">
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="py-16 text-center space-y-4">
            <div className="text-neutral-500 text-sm tracking-wider">MODEL NOT FOUND</div>
            <Link href="/" className="text-cyan-400 text-xs hover:underline inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> BACK TO COMMAND DECK
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-neutral-500 text-xs hover:text-cyan-400 inline-flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3 h-3" /> COMMAND DECK
          </Link>
          <h1 className="text-cyan-400 font-mono text-xl tracking-wider">{model.name}</h1>
          <div className="text-neutral-500 text-xs font-mono mt-1">
            {model.provider} · {model.status.toUpperCase()}
            {model.muted ? " · MUTED" : ""}
          </div>
        </div>
        <Button
          onClick={() => (model.muted ? unmuteModel(model.id) : muteModel(model.id))}
          className="bg-neutral-800 text-cyan-400 hover:bg-neutral-700 shrink-0"
        >
          {model.muted ? (
            <>
              <BellOff className="w-4 h-4 mr-2" />
              UNMUTE
            </>
          ) : (
            <>
              <Bell className="w-4 h-4 mr-2" />
              MUTE ALERTS
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "RPM", value: String(model.rpm) },
          { label: "P95", value: `${model.p95Ms} ms` },
          { label: "ERROR RATE", value: formatPct(model.errorRate) },
          { label: "COST 24H", value: formatUsd(model.costUsd24h) },
          { label: "TOKENS IN 24H", value: model.tokensIn24h.toLocaleString() },
          { label: "TOKENS OUT 24H", value: model.tokensOut24h.toLocaleString() },
        ].map((item) => (
          <Card key={item.label} className="bg-neutral-900 border-neutral-700">
            <CardContent className="p-3">
              <div className="text-[10px] text-neutral-500 tracking-wider mb-1">{item.label}</div>
              <div className="text-sm text-white font-mono">{item.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <SloBudgets model={model} history={history} />

      {chartData.length >= 2 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-neutral-400 tracking-wider">P95 LATENCY</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniHistoryChart data={chartData} dataKey="p95Ms" color="#00f0ff" />
            </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-neutral-400 tracking-wider">ERROR RATE</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniHistoryChart data={chartData} dataKey="errorRate" color="#f87171" />
            </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-neutral-400 tracking-wider">RPM</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniHistoryChart data={chartData} dataKey="rpm" color="#fbbf24" />
            </CardContent>
          </Card>
          <Card className="bg-neutral-900 border-neutral-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-neutral-400 tracking-wider">COST 24H</CardTitle>
            </CardHeader>
            <CardContent>
              <MiniHistoryChart data={chartData} dataKey="costUsd24h" color="#ff2a6d" />
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="bg-neutral-900 border-neutral-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-neutral-300 tracking-wider">ALERTS</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recent.length === 0 && (
            <div className="text-xs text-neutral-500 py-4 text-center">NO ALERTS FOR THIS MODEL</div>
          )}
          {recent.map((alert) => (
            <div key={alert.id} className="border border-neutral-800 rounded p-3 text-xs space-y-2">
              <div className="text-neutral-500 font-mono">
                {new Date(alert.ts).toLocaleTimeString("en-GB", { hour12: false })} · {alert.severity.toUpperCase()}
              </div>
              <div className="text-white">{alert.title}</div>
              <div className="text-neutral-400">{alert.detail}</div>
              {!alert.acknowledged && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[10px] text-cyan-400"
                  onClick={() => acknowledgeAlert(alert.id)}
                >
                  ACKNOWLEDGE
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

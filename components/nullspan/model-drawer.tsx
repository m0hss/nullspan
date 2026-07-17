"use client"

import { useMemo } from "react"
import Link from "next/link"
import { Area, AreaChart, XAxis } from "recharts"
import { ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { SloBudgets } from "@/components/nullspan/slo-budgets"
import { formatPct } from "@/lib/nullspan/format"
import type { AlertEvent, ModelHistoryPoint, ModelNode } from "@/lib/nullspan/types"

const drawerChartConfig = {
  p95Ms: { label: "p95 ms", color: "#00f0ff" },
} satisfies ChartConfig

type ModelDrawerProps = {
  model: ModelNode | null
  alerts: AlertEvent[]
  history: ModelHistoryPoint[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onMute: (modelId: string) => void
  onUnmute: (modelId: string) => void
  onAcknowledge: (alertId: string) => void
  disabled?: boolean
}

export function ModelDrawer({
  model,
  alerts,
  history,
  open,
  onOpenChange,
  onMute,
  onUnmute,
  onAcknowledge,
  disabled = false,
}: ModelDrawerProps) {
  const recent = model ? alerts.filter((a) => a.modelId === model.id).slice(0, 5) : []

  const chartData = useMemo(
    () =>
      history.map((p) => ({
        ...p,
        label: new Date(p.t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
      })),
    [history],
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-neutral-950 border-neutral-700 text-white w-full sm:max-w-md overflow-y-auto">
        {model && (
          <>
            <SheetHeader>
              <SheetTitle className="text-cyan-400 font-mono tracking-wider">{model.name}</SheetTitle>
              <SheetDescription className="text-neutral-500 font-mono flex items-center gap-2">
                <span>
                  {model.provider} · {model.status.toUpperCase()}
                  {model.muted ? " · MUTED" : ""}
                </span>
                <Link
                  href={`/models/${model.id}`}
                  className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
                >
                  OPEN FULL VIEW <ExternalLink className="w-3 h-3" />
                </Link>
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-6">
              <div>
                <div className="text-[10px] text-neutral-500 tracking-wider mb-3">LIVE SNAPSHOT</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "RPM", value: String(model.rpm) },
                    { label: "P95", value: `${model.p95Ms} ms` },
                    { label: "ERROR RATE", value: formatPct(model.errorRate) },
                    { label: "COST 24H", value: `$${model.costUsd24h.toFixed(2)}` },
                    { label: "TOKENS IN 24H", value: model.tokensIn24h.toLocaleString() },
                    { label: "TOKENS OUT 24H", value: model.tokensOut24h.toLocaleString() },
                  ].map((item) => (
                    <div key={item.label} className="bg-neutral-900 border border-neutral-800 p-3 rounded">
                      <div className="text-[10px] text-neutral-500 tracking-wider mb-1">{item.label}</div>
                      <div className="text-sm text-white font-mono">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <SloBudgets model={model} history={history} />

              {chartData.length >= 2 && (
                <div>
                  <div className="text-[10px] text-neutral-500 tracking-wider mb-2">P95 — LAST 60 TICKS</div>
                  <ChartContainer config={drawerChartConfig} className="h-24 w-full aspect-auto">
                    <AreaChart data={chartData} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                      <XAxis dataKey="label" hide />
                      <ChartTooltip
                        content={<ChartTooltipContent hideLabel indicator="line" />}
                      />
                      <Area
                        type="monotone"
                        dataKey="p95Ms"
                        stroke="#00f0ff"
                        fill="#00f0ff22"
                        strokeWidth={1.5}
                        isAnimationActive={false}
                        dot={false}
                      />
                    </AreaChart>
                  </ChartContainer>
                </div>
              )}

              <div>
                <div className="text-[10px] text-neutral-500 tracking-wider mb-3">RECENT ERRORS / ALERTS</div>
                <div className="space-y-2">
                  {recent.length === 0 && (
                    <div className="text-xs text-neutral-500 border border-neutral-800 rounded p-3">
                      No recent alerts for this model.
                    </div>
                  )}
                  {recent.map((alert) => (
                    <div key={alert.id} className="border border-neutral-800 rounded p-3 text-xs space-y-2">
                      <div className="text-neutral-500 font-mono">
                        {new Date(alert.ts).toLocaleTimeString("en-GB", { hour12: false })} · {alert.severity}
                      </div>
                      <div className="text-white">{alert.title}</div>
                      <div className="text-neutral-400">{alert.detail}</div>
                      {!alert.acknowledged && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={disabled}
                          title={disabled ? "Return to live to acknowledge" : undefined}
                          className="h-7 px-2 text-[10px] text-cyan-400 disabled:opacity-40"
                          onClick={() => onAcknowledge(alert.id)}
                        >
                          {disabled ? "REPLAY" : "ACKNOWLEDGE"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {model.muted ? (
                  <Button
                    disabled={disabled}
                    title={disabled ? "Return to live to unmute" : undefined}
                    className="bg-neutral-800 text-cyan-400 hover:bg-neutral-700 disabled:opacity-40"
                    onClick={() => onUnmute(model.id)}
                  >
                    UNMUTE
                  </Button>
                ) : (
                  <Button
                    disabled={disabled}
                    title={disabled ? "Return to live to mute" : undefined}
                    className="bg-neutral-800 text-cyan-400 hover:bg-neutral-700 disabled:opacity-40"
                    onClick={() => onMute(model.id)}
                  >
                    MUTE ALERTS
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="text-neutral-400 hover:text-white"
                  onClick={() => onOpenChange(false)}
                >
                  CLOSE
                </Button>
                {disabled && (
                  <span className="text-[10px] text-amber-400 font-mono tracking-wider ml-auto">REPLAY</span>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

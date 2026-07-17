"use client"

import { formatPct } from "@/lib/nullspan/format"
import { computeSloBurn, sloBurnColor } from "@/lib/nullspan/slo"
import type { ModelHistoryPoint, ModelNode } from "@/lib/nullspan/types"

type SloBudgetsProps = {
  model: ModelNode
  history: ModelHistoryPoint[]
}

export function SloBudgets({ model, history }: SloBudgetsProps) {
  const burn = computeSloBurn(model, history)
  if (burn.windowSize === 0) return null

  const rows = [
    {
      label: "LATENCY",
      target: `p95 ≤ ${model.slo.p95TargetMs}ms`,
      burnPct: burn.latencyBurnPct,
      breaches: burn.latencyBreaches,
    },
    {
      label: "ERRORS",
      target: `error ≤ ${formatPct(model.slo.errorRateTarget)}`,
      burnPct: burn.errorBurnPct,
      breaches: burn.errorBreaches,
    },
  ]

  return (
    <div>
      <div className="text-[10px] text-neutral-500 tracking-wider mb-3">
        SLO BUDGETS · LAST {burn.windowSize} TICKS
      </div>
      <div className="space-y-3 bg-neutral-900 border border-neutral-800 p-3 rounded">
        {rows.map((row) => {
          const color = sloBurnColor(row.burnPct)
          return (
            <div key={row.label}>
              <div className="flex items-center justify-between text-[10px] text-neutral-500 tracking-wider mb-1">
                <span>
                  {row.label} · {row.target}
                </span>
                <span className="font-mono" style={{ color }}>
                  {row.burnPct}% BURN
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width]"
                  style={{ width: `${Math.min(100, row.burnPct)}%`, backgroundColor: color }}
                />
              </div>
              <div className="text-[10px] text-neutral-600 mt-1">
                {row.breaches} breach{row.breaches === 1 ? "" : "es"} in window
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

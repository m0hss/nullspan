"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatUsd } from "@/lib/nullspan/format"
import type { ModelNode, ModelProvider } from "@/lib/nullspan/types"

type CostBreakdownProps = {
  models: ModelNode[]
}

const PROVIDER_COLOR: Record<ModelProvider, string> = {
  openai: "#00f0ff",
  anthropic: "#ff2a6d",
  groq: "#fbbf24",
  "self-hosted": "#a3a3a3",
}

const PROVIDER_LABEL: Record<ModelProvider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  groq: "Groq",
  "self-hosted": "Self-hosted",
}

export function CostBreakdown({ models }: CostBreakdownProps) {
  const { totals, grandTotal } = useMemo(() => {
    const map = new Map<ModelProvider, number>()
    for (const m of models) {
      map.set(m.provider, (map.get(m.provider) ?? 0) + m.costUsd24h)
    }
    const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]) as [ModelProvider, number][]
    const grand = sorted.reduce((s, [, v]) => s + v, 0)
    return { totals: sorted, grandTotal: grand }
  }, [models])

  const maxCost = totals[0]?.[1] ?? 1

  return (
    <Card className="bg-neutral-900 border-neutral-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-neutral-300 tracking-wider">COST 24H BY PROVIDER</CardTitle>
          <span className="text-sm font-mono text-white">{formatUsd(grandTotal)}</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {totals.map(([provider, cost]) => {
          const pct = maxCost > 0 ? (cost / maxCost) * 100 : 0
          const color = PROVIDER_COLOR[provider]
          return (
            <div key={provider}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-neutral-400 font-mono">{PROVIDER_LABEL[provider]}</span>
                <span className="text-xs text-white font-mono tabular-nums">{formatUsd(cost)}</span>
              </div>
              <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          )
        })}
        {totals.length === 0 && (
          <div className="text-xs text-neutral-500 text-center py-2">No cost data</div>
        )}
      </CardContent>
    </Card>
  )
}

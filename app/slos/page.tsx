"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { SloBudgets } from "@/components/nullspan/slo-budgets"
import { useOps } from "@/components/nullspan/live-ops-provider"
import { computeSloBurn } from "@/lib/nullspan/slo"
import type { ModelStatus } from "@/lib/nullspan/types"

function statusDot(status: ModelStatus): string {
  if (status === "healthy") return "bg-cyan-400"
  if (status === "degraded") return "bg-amber-400"
  return "bg-red-500"
}

export default function SlosPage() {
  const { models, modelHistory } = useOps()

  const ranked = useMemo(
    () =>
      models
        .map((model) => ({ model, burn: computeSloBurn(model, modelHistory[model.id] ?? []) }))
        .sort((a, b) => b.burn.worstBurnPct - a.burn.worstBurnPct),
    [models, modelHistory],
  )

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-sm font-medium text-neutral-300 tracking-wider">SLO OVERVIEW</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ranked.map(({ model }) => (
          <Link
            key={model.id}
            href={`/models/${model.id}`}
            className="block rounded-lg focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
          >
            <Card className="bg-neutral-900 border-neutral-700 h-full transition-colors hover:border-cyan-500/40 hover:bg-neutral-900/80">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${statusDot(model.status)} ${
                        model.status !== "down" ? "animate-pulse" : ""
                      }`}
                    />
                    <span className="text-cyan-400 font-mono">{model.name}</span>
                  </div>
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider">{model.provider}</span>
                </div>
              </CardHeader>
              <CardContent>
                <SloBudgets model={model} history={modelHistory[model.id] ?? []} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}

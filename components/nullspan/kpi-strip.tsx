"use client"

import { Card, CardContent } from "@/components/ui/card"
import { formatPct, formatUsd } from "@/lib/nullspan/format"
import type { OpsKpis } from "@/lib/nullspan/types"

type KpiStripProps = {
  kpis: OpsKpis
}

export function KpiStrip({ kpis }: KpiStripProps) {
  const items = [
    { label: "REQUESTS / MIN", value: kpis.requestsPerMin.toLocaleString() },
    { label: "P95 LATENCY", value: `${kpis.p95LatencyMs} ms` },
    { label: "TOKEN SPEND 24H", value: formatUsd(kpis.tokenSpendUsd24h) },
    { label: "ERROR RATE", value: formatPct(kpis.errorRate) },
    { label: "ACTIVE MODELS", value: String(kpis.activeModels) },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {items.map((item) => (
        <Card key={item.label} className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-4">
            <div className="text-[10px] text-neutral-500 tracking-wider mb-2">{item.label}</div>
            <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums">{item.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

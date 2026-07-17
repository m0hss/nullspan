import type { AlertEvent, ModelNode, OpsKpis, TimeseriesPoint } from "./types"

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function jitter(value: number, pct: number) {
  const delta = value * pct * (Math.random() * 2 - 1)
  return value + delta
}

export function deriveKpis(models: ModelNode[], latest?: TimeseriesPoint): OpsKpis {
  const live = models.filter((m) => m.status !== "down")
  const requestsPerMin = latest?.rpm ?? models.reduce((sum, m) => sum + m.rpm, 0)
  const weightedLatency =
    live.length === 0
      ? 0
      : live.reduce((sum, m) => sum + m.p95Ms * m.rpm, 0) / Math.max(1, live.reduce((s, m) => s + m.rpm, 0))

  return {
    requestsPerMin: Math.round(requestsPerMin),
    p95LatencyMs: Math.round(latest?.latencyP95 ?? weightedLatency),
    tokenSpendUsd24h: Number(models.reduce((sum, m) => sum + m.costUsd24h, 0).toFixed(2)),
    errorRate: Number(
      (
        latest?.errorRate ??
        models.reduce((sum, m) => sum + m.errorRate * Math.max(m.rpm, 1), 0) /
          Math.max(
            1,
            models.reduce((s, m) => s + Math.max(m.rpm, 1), 0),
          )
      ).toFixed(4),
    ),
    activeModels: live.length,
  }
}

export function tickModels(models: ModelNode[]): ModelNode[] {
  return models.map((model) => {
    if (model.status === "down") {
      // Rare recovery flicker for demo realism
      if (Math.random() < 0.02) {
        return {
          ...model,
          status: "degraded",
          rpm: 24,
          p95Ms: 1800,
          errorRate: 0.12,
        }
      }
      return model
    }

    const rpm = Math.max(0, Math.round(jitter(model.rpm, 0.04)))
    const p95Ms = Math.max(40, Math.round(jitter(model.p95Ms, 0.05)))
    const errorRate = clamp(Number(jitter(model.errorRate, 0.15).toFixed(4)), 0, 1)
    const costUsd24h = Number((model.costUsd24h + rpm * 0.00008).toFixed(2))

    let status = model.status
    if (errorRate > 0.05 || p95Ms > 1400) status = "degraded"
    else if (errorRate < 0.015 && p95Ms < 900) status = "healthy"

    return {
      ...model,
      rpm,
      p95Ms,
      errorRate,
      costUsd24h,
      tokensIn24h: model.tokensIn24h + Math.round(rpm * 18),
      tokensOut24h: model.tokensOut24h + Math.round(rpm * (model.tokensOut24h === 0 ? 0 : 4)),
      status,
    }
  })
}

export function tickTimeseries(series: TimeseriesPoint[], models: ModelNode[]): TimeseriesPoint[] {
  const rpm = models.reduce((sum, m) => sum + m.rpm, 0)
  const live = models.filter((m) => m.status !== "down")
  const latencyP95 =
    live.length === 0
      ? 0
      : Math.round(live.reduce((sum, m) => sum + m.p95Ms * m.rpm, 0) / Math.max(1, live.reduce((s, m) => s + m.rpm, 0)))
  const errorRate = Number(
    (
      models.reduce((sum, m) => sum + m.errorRate * Math.max(m.rpm, 1), 0) /
      Math.max(
        1,
        models.reduce((s, m) => s + Math.max(m.rpm, 1), 0),
      )
    ).toFixed(4),
  )
  const lastCost = series[series.length - 1]?.costUsd ?? 18
  const next: TimeseriesPoint = {
    t: new Date().toISOString(),
    latencyP95: Math.max(40, Math.round(jitter(latencyP95 || 700, 0.03))),
    costUsd: Number((lastCost + rpm * 0.00002 + (Math.random() - 0.45) * 0.15).toFixed(2)),
    rpm: Math.round(jitter(rpm, 0.02)),
    errorRate,
  }
  return [...series.slice(-47), next]
}

const alertPool: Omit<AlertEvent, "id" | "ts" | "acknowledged">[] = [
  {
    severity: "warn",
    title: "latency drift on gpt-4.1-mini",
    detail: "p95 climbed 18% vs prior 15m window.",
    modelId: "gpt-4.1-mini",
  },
  {
    severity: "critical",
    title: "error spike on sonnet-5",
    detail: "5xx ratio crossed 2.5% — investigate provider path.",
    modelId: "sonnet-5",
  },
  {
    severity: "info",
    title: "cost curve flattening",
    detail: "Token spend rate returned within ±8% of baseline.",
    modelId: "llama-3.3-70b",
  },
  {
    severity: "warn",
    title: "embed-v3 queue depth high",
    detail: "Batch embed backlog growing; expect p95 bump.",
    modelId: "embed-v3",
  },
]

const LINK_BLIP_CHANCE = 0.02

export function rollLinkBlip(): number {
  if (Math.random() > LINK_BLIP_CHANCE) return 0
  return 1 + Math.floor(Math.random() * 2)
}

export function maybePushAlert(alerts: AlertEvent[], mutedModelIds: Set<string>): AlertEvent[] {
  if (Math.random() > 0.18) return alerts
  const template = alertPool[Math.floor(Math.random() * alertPool.length)]
  if (template.modelId && mutedModelIds.has(template.modelId)) return alerts
  const next: AlertEvent = {
    ...template,
    id: `alert-${Date.now()}`,
    ts: new Date().toISOString(),
    acknowledged: false,
  }
  return [next, ...alerts].slice(0, 24)
}

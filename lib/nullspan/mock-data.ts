import type { AlertEvent, IncidentRecord, ModelHistoryPoint, ModelNode, SloConfig, TimeseriesPoint } from "./types"

type Env = "PROD" | "STAGING"

/** Floor to the current UTC minute so SSR + client seed the same timestamps. */
function seedNowMs(): number {
  return Math.floor(Date.now() / 60_000) * 60_000
}

function minutesAgo(now: number, mins: number): string {
  return new Date(now - mins * 60_000).toISOString()
}

// Per-model SLO targets — tuned so the degraded PROD seed (sonnet-5) burns hot
// immediately and healthy models sit comfortably under budget for demo realism.
const SLO_BY_MODEL: Record<string, SloConfig> = {
  "gpt-4.1-mini": { p95TargetMs: 900, errorRateTarget: 0.02, budgetPct: 0.05 },
  "sonnet-5": { p95TargetMs: 900, errorRateTarget: 0.02, budgetPct: 0.05 },
  "llama-3.3-70b": { p95TargetMs: 500, errorRateTarget: 0.02, budgetPct: 0.05 },
  "embed-v3": { p95TargetMs: 200, errorRateTarget: 0.01, budgetPct: 0.05 },
  "rerank-fast": { p95TargetMs: 300, errorRateTarget: 0.02, budgetPct: 0.05 },
}

function sloFor(modelId: string): SloConfig {
  return SLO_BY_MODEL[modelId] ?? { p95TargetMs: 800, errorRateTarget: 0.02, budgetPct: 0.05 }
}

export function buildSeedModels(env: Env = "PROD"): ModelNode[] {
  if (env === "STAGING") {
    return [
      {
        id: "gpt-4.1-mini",
        name: "gpt-4.1-mini",
        provider: "openai",
        status: "healthy",
        rpm: 38,
        p95Ms: 580,
        errorRate: 0.001,
        costUsd24h: 14.2,
        tokensIn24h: 920_000,
        tokensOut24h: 240_000,
        muted: false,
        slo: sloFor("gpt-4.1-mini"),
      },
      {
        id: "sonnet-5",
        name: "sonnet-5",
        provider: "anthropic",
        status: "healthy",
        rpm: 14,
        p95Ms: 720,
        errorRate: 0.002,
        costUsd24h: 22.1,
        tokensIn24h: 580_000,
        tokensOut24h: 160_000,
        muted: false,
        slo: sloFor("sonnet-5"),
      },
      {
        id: "llama-3.3-70b",
        name: "llama-3.3-70b",
        provider: "groq",
        status: "healthy",
        rpm: 52,
        p95Ms: 290,
        errorRate: 0.001,
        costUsd24h: 3.8,
        tokensIn24h: 1_400_000,
        tokensOut24h: 380_000,
        muted: false,
        slo: sloFor("llama-3.3-70b"),
      },
      {
        id: "embed-v3",
        name: "embed-v3",
        provider: "openai",
        status: "healthy",
        rpm: 94,
        p95Ms: 88,
        errorRate: 0.0005,
        costUsd24h: 2.4,
        tokensIn24h: 4_100_000,
        tokensOut24h: 0,
        muted: false,
        slo: sloFor("embed-v3"),
      },
      {
        id: "rerank-fast",
        name: "rerank-fast",
        provider: "self-hosted",
        status: "healthy",
        rpm: 22,
        p95Ms: 140,
        errorRate: 0.001,
        costUsd24h: 0.6,
        tokensIn24h: 320_000,
        tokensOut24h: 0,
        muted: false,
        slo: sloFor("rerank-fast"),
      },
    ]
  }

  return [
    {
      id: "gpt-4.1-mini",
      name: "gpt-4.1-mini",
      provider: "openai",
      status: "healthy",
      rpm: 412,
      p95Ms: 640,
      errorRate: 0.004,
      costUsd24h: 186.4,
      tokensIn24h: 12_400_000,
      tokensOut24h: 3_100_000,
      muted: false,
      slo: sloFor("gpt-4.1-mini"),
    },
    {
      id: "sonnet-5",
      name: "sonnet-5",
      provider: "anthropic",
      status: "degraded",
      rpm: 188,
      p95Ms: 1280,
      errorRate: 0.028,
      costUsd24h: 312.7,
      tokensIn24h: 8_200_000,
      tokensOut24h: 2_450_000,
      muted: false,
      slo: sloFor("sonnet-5"),
    },
    {
      id: "llama-3.3-70b",
      name: "llama-3.3-70b",
      provider: "groq",
      status: "healthy",
      rpm: 526,
      p95Ms: 310,
      errorRate: 0.006,
      costUsd24h: 42.1,
      tokensIn24h: 18_600_000,
      tokensOut24h: 4_800_000,
      muted: false,
      slo: sloFor("llama-3.3-70b"),
    },
    {
      id: "embed-v3",
      name: "embed-v3",
      provider: "openai",
      status: "healthy",
      rpm: 980,
      p95Ms: 95,
      errorRate: 0.001,
      costUsd24h: 28.9,
      tokensIn24h: 52_000_000,
      tokensOut24h: 0,
      muted: false,
      slo: sloFor("embed-v3"),
    },
    {
      id: "rerank-fast",
      name: "rerank-fast",
      provider: "self-hosted",
      status: "down",
      rpm: 0,
      p95Ms: 0,
      errorRate: 1,
      costUsd24h: 4.2,
      tokensIn24h: 420_000,
      tokensOut24h: 0,
      muted: false,
      slo: sloFor("rerank-fast"),
    },
  ]
}

export function buildSeedAlerts(env: Env = "PROD"): AlertEvent[] {
  const now = seedNowMs()

  if (env === "STAGING") {
    return [
      {
        id: "alert-s1",
        ts: minutesAgo(now, 12),
        severity: "info",
        title: "staging deploy detected",
        detail: "New artifact pushed to staging; traffic warm-up in progress.",
        acknowledged: false,
      },
      {
        id: "alert-s2",
        ts: minutesAgo(now, 34),
        severity: "warn",
        title: "embed-v3 cache miss rate elevated",
        detail: "Cache miss ratio at 18% vs 8% baseline — cold start after deploy.",
        modelId: "embed-v3",
        acknowledged: true,
      },
    ]
  }

  return [
    {
      id: "alert-1",
      ts: minutesAgo(now, 2),
      severity: "critical",
      title: "p95 > 1200ms on sonnet-5",
      detail: "Anthropic path breached latency SLO for 3 consecutive windows.",
      modelId: "sonnet-5",
      acknowledged: false,
    },
    {
      id: "alert-2",
      ts: minutesAgo(now, 8),
      severity: "warn",
      title: "token burn +47% vs baseline",
      detail: "24h spend trending above rolling 7d baseline on gpt-4.1-mini.",
      modelId: "gpt-4.1-mini",
      acknowledged: false,
    },
    {
      id: "alert-3",
      ts: minutesAgo(now, 18),
      severity: "critical",
      title: "provider 429 burst",
      detail: "OpenAI rate-limit spike detected on embed-v3 (cleared).",
      modelId: "embed-v3",
      acknowledged: true,
    },
    {
      id: "alert-4",
      ts: minutesAgo(now, 26),
      severity: "critical",
      title: "rerank-fast unreachable",
      detail: "Self-hosted reranker health check failed — traffic shifted.",
      modelId: "rerank-fast",
      acknowledged: false,
    },
    {
      id: "alert-5",
      ts: minutesAgo(now, 41),
      severity: "info",
      title: "groq capacity warm",
      detail: "llama-3.3-70b RPM elevated; headroom still within band.",
      modelId: "llama-3.3-70b",
      acknowledged: true,
    },
  ]
}

export function buildSeedModelHistory(models: ModelNode[], points = 30): Record<string, ModelHistoryPoint[]> {
  const now = seedNowMs()
  const result: Record<string, ModelHistoryPoint[]> = {}
  for (const model of models) {
    const arr: ModelHistoryPoint[] = []
    for (let i = points - 1; i >= 0; i--) {
      const wave = Math.sin(i / 5) * model.p95Ms * 0.05
      const errWave = Math.sin(i / 4) * model.errorRate * 0.1
      arr.push({
        t: new Date(now - i * 2_000).toISOString(),
        p95Ms: Math.max(0, Math.round(model.p95Ms + wave)),
        errorRate: Math.max(0, Number((model.errorRate + errWave).toFixed(4))),
        rpm: Math.max(0, Math.round(model.rpm + Math.sin(i / 3) * model.rpm * 0.05)),
        costUsd24h: Math.max(0, Number((model.costUsd24h - i * model.rpm * 0.00008).toFixed(2))),
      })
    }
    result[model.id] = arr
  }
  return result
}

export function buildSeedIncidents(env: Env = "PROD"): IncidentRecord[] {
  const now = seedNowMs()

  if (env === "STAGING") return []

  return [
    {
      id: "incident-rerank-fast-seed-1",
      modelId: "rerank-fast",
      startedAt: minutesAgo(now, 52),
      resolvedAt: minutesAgo(now, 26),
      phase: "resolved",
      peakP95Ms: 2600,
      alertIds: ["alert-4"],
    },
    {
      id: "incident-embed-v3-seed-1",
      modelId: "embed-v3",
      startedAt: minutesAgo(now, 24),
      resolvedAt: minutesAgo(now, 18),
      phase: "resolved",
      peakP95Ms: 410,
      alertIds: ["alert-3"],
    },
  ]
}

export function buildSeedTimeseries(points = 36, env: Env = "PROD"): TimeseriesPoint[] {
  const now = seedNowMs()
  const series: TimeseriesPoint[] = []

  const base = env === "STAGING"
    ? { latency: 480, cost: 2.4, rpm: 220, errorRate: 0.0015, latencyAmp: 20, costAmp: 0.4, rpmAmp: 30 }
    : { latency: 720, cost: 18,  rpm: 1650, errorRate: 0.012, latencyAmp: 40, costAmp: 3, rpmAmp: 120 }

  for (let i = points - 1; i >= 0; i--) {
    const t = new Date(now - i * 2 * 60_000)
    const wave = Math.sin(i / 4) * base.latencyAmp
    series.push({
      t: t.toISOString(),
      latencyP95: Math.round(base.latency + wave + (i % 5) * 6),
      costUsd: Number((base.cost + Math.cos(i / 5) * base.costAmp + i * (env === "STAGING" ? 0.004 : 0.05)).toFixed(2)),
      rpm: Math.round(base.rpm + Math.sin(i / 3) * base.rpmAmp),
      errorRate: Number((base.errorRate + Math.max(0, Math.sin(i / 6) * (env === "STAGING" ? 0.0005 : 0.008))).toFixed(4)),
    })
  }
  return series
}

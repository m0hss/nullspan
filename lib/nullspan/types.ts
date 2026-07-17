export type ModelProvider = "openai" | "anthropic" | "groq" | "self-hosted"

export type ModelStatus = "healthy" | "degraded" | "down"

export type SloConfig = {
  p95TargetMs: number
  errorRateTarget: number
  budgetPct: number // allowed breach ratio over the rolling window, e.g. 0.05 = 5%
}

export type ModelNode = {
  id: string
  name: string
  provider: ModelProvider
  status: ModelStatus
  rpm: number
  p95Ms: number
  errorRate: number // 0–1
  costUsd24h: number
  tokensIn24h: number
  tokensOut24h: number
  muted: boolean
  slo: SloConfig
}

export type AlertSeverity = "info" | "warn" | "critical"

export type AlertEvent = {
  id: string
  ts: string // ISO
  severity: AlertSeverity
  title: string
  detail: string
  modelId?: string
  acknowledged: boolean
}

export type ModelHistoryPoint = {
  t: string // ISO
  p95Ms: number
  errorRate: number
  rpm: number
  costUsd24h: number
}

export type TimeseriesPoint = {
  t: string // ISO
  latencyP95: number
  costUsd: number
  rpm: number
  errorRate: number
}

export type OpsKpis = {
  requestsPerMin: number
  p95LatencyMs: number
  tokenSpendUsd24h: number
  errorRate: number
  activeModels: number
}

export type OpsSnapshot = {
  models: ModelNode[]
  alerts: AlertEvent[]
  timeseries: TimeseriesPoint[]
  kpis: OpsKpis
  env: "PROD" | "STAGING"
  connected: boolean
  updatedAt: string
  modelHistory: Record<string, ModelHistoryPoint[]>
}

export type DeckFrame = {
  t: string // ISO
  models: ModelNode[]
  alerts: AlertEvent[]
  timeseries: TimeseriesPoint[]
  modelHistory: Record<string, ModelHistoryPoint[]>
}

export type IncidentPhase = "degrading" | "outage" | "recovering" | "resolved"

export type IncidentRecord = {
  id: string // matches the scripted runId in incident.ts
  modelId: string
  startedAt: string // ISO
  resolvedAt: string | null
  phase: IncidentPhase
  peakP95Ms: number
  alertIds: string[]
}

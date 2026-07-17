import type { ModelHistoryPoint, ModelNode } from "./types"

export type SloBurn = {
  latencyBurnPct: number // 100 = fully burned through the allotted budget
  errorBurnPct: number
  worstBurnPct: number
  latencyBreaches: number
  errorBreaches: number
  windowSize: number
}

const EMPTY_BURN: SloBurn = {
  latencyBurnPct: 0,
  errorBurnPct: 0,
  worstBurnPct: 0,
  latencyBreaches: 0,
  errorBreaches: 0,
  windowSize: 0,
}

/**
 * Derives budget burn from the rolling per-model history window: what fraction of
 * recent ticks breached the SLO target, divided by the allowed breach budget.
 * 100% = right at budget, >100% = burning through the error/latency budget.
 */
export function computeSloBurn(model: ModelNode, history: ModelHistoryPoint[]): SloBurn {
  const windowSize = history.length
  if (windowSize === 0) return EMPTY_BURN

  const { p95TargetMs, errorRateTarget, budgetPct } = model.slo

  let latencyBreaches = 0
  let errorBreaches = 0
  for (const point of history) {
    if (point.p95Ms > p95TargetMs) latencyBreaches++
    if (point.errorRate > errorRateTarget) errorBreaches++
  }

  const latencyBurnPct = Math.min(999, Math.round(((latencyBreaches / windowSize) / budgetPct) * 100))
  const errorBurnPct = Math.min(999, Math.round(((errorBreaches / windowSize) / budgetPct) * 100))

  return {
    latencyBurnPct,
    errorBurnPct,
    worstBurnPct: Math.max(latencyBurnPct, errorBurnPct),
    latencyBreaches,
    errorBreaches,
    windowSize,
  }
}

export function sloBurnColor(burnPct: number): string {
  if (burnPct >= 100) return "#f87171" // red
  if (burnPct >= 70) return "#fbbf24" // amber
  return "#00f0ff" // cyan
}

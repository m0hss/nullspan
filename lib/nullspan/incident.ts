import type { AlertEvent, ModelNode } from "./types"

export type IncidentState = {
  modelId: string
  tick: number
  startedAt: number // epoch ms, keeps alert ids unique across repeat incidents on the same model
  baseP95Ms: number
  baseErrorRate: number
  baseRpm: number
}

// Phase boundaries (each tick = 2s)
// 0-7:  degrading  (16s) – p95 climbs, status=degraded
// 8-19: outage     (24s) – status=down, rpm=0, errorRate=1
// 20-29: recovering (20s) – metrics ease back, status=degraded→healthy
export const OUTAGE_START = 8
export const RECOVERY_START = 20
export const INCIDENT_END = 30

function makeAlert(
  id: string,
  severity: AlertEvent["severity"],
  title: string,
  detail: string,
  modelId: string,
): AlertEvent {
  return { id, ts: new Date().toISOString(), severity, title, detail, modelId, acknowledged: false }
}

/**
 * Pure helper called at the end of the normal tick branch.
 * Receives the already-jittered models + alerts and overrides the incident model.
 */
export function applyIncidentTick(
  models: ModelNode[],
  alerts: AlertEvent[],
  incident: IncidentState,
): { models: ModelNode[]; alerts: AlertEvent[]; incident: IncidentState | null } {
  const { modelId, tick, startedAt, baseP95Ms, baseErrorRate, baseRpm } = incident
  const runId = `incident-${modelId}-${startedAt}`

  // Push scripted alerts at phase transitions; deterministic ids prevent duplicates within one run,
  // startedAt keeps ids unique across repeat incidents on the same model.
  let nextAlerts = alerts
  function maybeAlert(id: string, alert: AlertEvent) {
    if (!nextAlerts.some((a) => a.id === id)) {
      nextAlerts = [alert, ...nextAlerts].slice(0, 24)
    }
  }

  if (tick === 0)
    maybeAlert(
      `${runId}-degrading`,
      makeAlert(`${runId}-degrading`, "warn", `${modelId} degrading`, "p95 climbing — potential incident forming.", modelId),
    )
  if (tick === OUTAGE_START)
    maybeAlert(
      `${runId}-outage`,
      makeAlert(`${runId}-outage`, "critical", `${modelId} DOWN`, "Health checks failing. Traffic shifted to fallback.", modelId),
    )
  if (tick === RECOVERY_START)
    maybeAlert(
      `${runId}-recovering`,
      makeAlert(`${runId}-recovering`, "info", `${modelId} recovering`, "Metrics returning to baseline. Monitoring closely.", modelId),
    )

  // Override the target model's jittered values with scripted incident values
  const nextModels = models.map((m) => {
    if (m.id !== modelId) return m

    if (tick < OUTAGE_START) {
      // Degrading: p95 climbs 1x→3x, errorRate ramps to 15%
      const progress = tick / (OUTAGE_START - 1)
      return {
        ...m,
        p95Ms: Math.round(baseP95Ms * (1 + progress * 2)),
        errorRate: Math.min(0.15, baseErrorRate + progress * 0.12),
        status: "degraded" as const,
      }
    }

    if (tick < RECOVERY_START) {
      // Outage
      return { ...m, status: "down" as const, rpm: 0, p95Ms: 0, errorRate: 1 }
    }

    // Recovering: ease from peak degraded back to baseline
    const progress = (tick - RECOVERY_START) / (INCIDENT_END - RECOVERY_START)
    return {
      ...m,
      p95Ms: Math.round(baseP95Ms * (3 - 2 * progress)),
      errorRate: Math.max(baseErrorRate, 0.15 * (1 - progress) + baseErrorRate * progress),
      rpm: Math.round(baseRpm * progress),
      status: progress > 0.6 ? ("healthy" as const) : ("degraded" as const),
    }
  })

  const nextTick = tick + 1
  const nextIncident: IncidentState | null =
    nextTick >= INCIDENT_END ? null : { ...incident, tick: nextTick }

  // Push resolution alert when incident ends
  if (nextIncident === null) {
    const resolvedId = `${runId}-resolved`
    maybeAlert(
      resolvedId,
      makeAlert(resolvedId, "info", `${modelId} incident resolved`, "All metrics returned to normal operating range.", modelId),
    )
  }

  return { models: nextModels, alerts: nextAlerts, incident: nextIncident }
}

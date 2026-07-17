"use client"

import { useCallback, useEffect, useReducer, useState } from "react"
import { applyIncidentTick, INCIDENT_END, OUTAGE_START, RECOVERY_START, type IncidentState } from "./incident"
import { deriveKpis, maybePushAlert, rollLinkBlip, tickModels, tickTimeseries } from "./live"
import {
  buildSeedAlerts,
  buildSeedIncidents,
  buildSeedModelHistory,
  buildSeedModels,
  buildSeedTimeseries,
} from "./mock-data"
import { loadPersisted, savePersisted } from "./persistence"
import type {
  AlertEvent,
  DeckFrame,
  IncidentPhase,
  IncidentRecord,
  ModelHistoryPoint,
  ModelNode,
  OpsSnapshot,
  TimeseriesPoint,
} from "./types"

const TICK_MS = 2000
const CRITICAL_PULSE_THROTTLE_MS = 10_000
const FRAME_CAP = 150

type Env = "PROD" | "STAGING"

type OpsState = {
  env: Env
  models: ModelNode[]
  alerts: AlertEvent[]
  timeseries: TimeseriesPoint[]
  modelHistory: Record<string, ModelHistoryPoint[]>
  incident: IncidentState | null
  connected: boolean
  updatedAt: string
  linkBlipTicksRemaining: number
  criticalPulseKey: string | null
  criticalPulseAt: number
  frames: DeckFrame[]
  incidentLog: IncidentRecord[]
}

type OpsAction =
  | { type: "tick" }
  | { type: "acknowledgeAlert"; alertId: string }
  | { type: "acknowledgeAllCritical" }
  | { type: "muteModel"; modelId: string }
  | { type: "unmuteModel"; modelId: string }
  | { type: "setEnv"; env: Env }
  | { type: "startIncident" }
  | { type: "hydrate"; ackedAlertIds: string[]; mutedModelIds: string[]; env: Env }

function seedForEnv(
  env: Env,
): Pick<OpsState, "models" | "alerts" | "timeseries" | "modelHistory" | "incidentLog"> {
  const models = buildSeedModels(env)
  return {
    models,
    alerts: buildSeedAlerts(env),
    timeseries: buildSeedTimeseries(36, env),
    modelHistory: buildSeedModelHistory(models),
    incidentLog: buildSeedIncidents(env),
  }
}

function derivePhase(tick: number, isResolved: boolean): IncidentPhase {
  if (isResolved) return "resolved"
  if (tick < OUTAGE_START) return "degrading"
  if (tick < RECOVERY_START) return "outage"
  return "recovering"
}

function buildFrame(
  t: string,
  models: ModelNode[],
  alerts: AlertEvent[],
  timeseries: TimeseriesPoint[],
  modelHistory: Record<string, ModelHistoryPoint[]>,
): DeckFrame {
  return { t, models, alerts, timeseries, modelHistory }
}

function initOpsState(): OpsState {
  const seed = seedForEnv("PROD")
  // Floored to the minute so SSR HTML matches the client's first paint
  const updatedAt = new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString()
  return {
    env: "PROD",
    ...seed,
    incident: null,
    connected: true,
    updatedAt,
    linkBlipTicksRemaining: 0,
    criticalPulseKey: null,
    criticalPulseAt: 0,
    frames: [buildFrame(updatedAt, seed.models, seed.alerts, seed.timeseries, seed.modelHistory)],
  }
}

function applyPersisted(
  state: OpsState,
  ackedAlertIds: string[],
  mutedModelIds: string[],
): Pick<OpsState, "models" | "alerts"> {
  const ackedSet = new Set(ackedAlertIds)
  const mutedSet = new Set(mutedModelIds)
  return {
    alerts: state.alerts.map((a) => (ackedSet.has(a.id) ? { ...a, acknowledged: true } : a)),
    models: state.models.map((m) => (mutedSet.has(m.id) ? { ...m, muted: true } : m)),
  }
}

function appendModelHistory(
  prevHistory: Record<string, ModelHistoryPoint[]>,
  models: ModelNode[],
): Record<string, ModelHistoryPoint[]> {
  const next: Record<string, ModelHistoryPoint[]> = {}
  const now = new Date().toISOString()
  for (const m of models) {
    const prev = prevHistory[m.id] ?? []
    next[m.id] = [
      ...prev.slice(-29),
      { t: now, p95Ms: m.p95Ms, errorRate: m.errorRate, rpm: m.rpm, costUsd24h: m.costUsd24h },
    ]
  }
  return next
}

function pushFrame(state: OpsState, frame: DeckFrame): DeckFrame[] {
  return [...state.frames.slice(-(FRAME_CAP - 1)), frame]
}

function opsReducer(state: OpsState, action: OpsAction): OpsState {
  switch (action.type) {
    case "tick": {
      let nextState: OpsState

      if (state.linkBlipTicksRemaining > 0) {
        const remaining = state.linkBlipTicksRemaining - 1
        nextState = { ...state, connected: remaining === 0, linkBlipTicksRemaining: remaining }
      } else {
        const blipTicks = rollLinkBlip()
        if (blipTicks > 0) {
          nextState = { ...state, connected: false, linkBlipTicksRemaining: blipTicks }
        } else {
          let nextModels = tickModels(state.models)
          const muted = new Set(nextModels.filter((m) => m.muted).map((m) => m.id))
          let nextAlerts = maybePushAlert(state.alerts, muted)
          let nextIncident = state.incident

          // Apply incident phase override on top of normal jitter, before deriving
          // timeseries/history so the chart, KPIs, and sparklines never lag the incident by a tick.
          if (state.incident) {
            const result = applyIncidentTick(nextModels, nextAlerts, state.incident)
            nextModels = result.models
            nextAlerts = result.alerts
            nextIncident = result.incident
          }

          const nextTimeseries = tickTimeseries(state.timeseries, nextModels)
          const nextHistory = appendModelHistory(state.modelHistory, nextModels)

          // Detect newly landed, unacknowledged criticals for the visual escalation flash/ping.
          // Throttled so a burst of alerts doesn't spam the flash — restraint over spectacle.
          const priorIds = new Set(state.alerts.map((a) => a.id))
          const newCriticals = nextAlerts.filter(
            (a) => a.severity === "critical" && !a.acknowledged && !priorIds.has(a.id),
          )
          let criticalPulseKey = state.criticalPulseKey
          let criticalPulseAt = state.criticalPulseAt
          const now = Date.now()
          if (newCriticals.length > 0 && now - state.criticalPulseAt > CRITICAL_PULSE_THROTTLE_MS) {
            criticalPulseKey = newCriticals[0].id
            criticalPulseAt = now
          }

          // Keep the incident log record for the active incident in sync: phase,
          // peak p95, resolution timestamp, and any newly-scripted alerts on its trail.
          let nextIncidentLog = state.incidentLog
          if (state.incident) {
            const runId = `incident-${state.incident.modelId}-${state.incident.startedAt}`
            const recordIndex = nextIncidentLog.findIndex((r) => r.id === runId)
            if (recordIndex !== -1) {
              const record = nextIncidentLog[recordIndex]
              const targetModel = nextModels.find((m) => m.id === state.incident!.modelId)
              const newTrailAlertIds = nextAlerts
                .filter((a) => a.id.startsWith(runId) && !priorIds.has(a.id))
                .map((a) => a.id)
              const isResolved = nextIncident === null
              const updatedRecord: IncidentRecord = {
                ...record,
                phase: derivePhase(isResolved ? INCIDENT_END : nextIncident!.tick, isResolved),
                peakP95Ms: Math.max(record.peakP95Ms, targetModel?.p95Ms ?? 0),
                resolvedAt: isResolved ? new Date().toISOString() : null,
                alertIds: newTrailAlertIds.length > 0 ? [...record.alertIds, ...newTrailAlertIds] : record.alertIds,
              }
              nextIncidentLog = nextIncidentLog.map((r, i) => (i === recordIndex ? updatedRecord : r))
            }
          }

          nextState = {
            ...state,
            models: nextModels,
            timeseries: nextTimeseries,
            alerts: nextAlerts,
            incident: nextIncident,
            modelHistory: nextHistory,
            connected: true,
            updatedAt: new Date().toISOString(),
            criticalPulseKey,
            criticalPulseAt,
            incidentLog: nextIncidentLog,
          }
        }
      }

      const frame = buildFrame(
        nextState.updatedAt,
        nextState.models,
        nextState.alerts,
        nextState.timeseries,
        nextState.modelHistory,
      )
      return { ...nextState, frames: pushFrame(state, frame) }
    }

    case "setEnv": {
      const fresh = seedForEnv(action.env)
      const updatedAt = new Date().toISOString()
      return {
        ...state,
        env: action.env,
        ...fresh,
        incident: null,
        connected: true,
        updatedAt,
        linkBlipTicksRemaining: 0,
        criticalPulseKey: null,
        criticalPulseAt: 0,
        frames: [buildFrame(updatedAt, fresh.models, fresh.alerts, fresh.timeseries, fresh.modelHistory)],
      }
    }

    case "acknowledgeAlert":
      return {
        ...state,
        alerts: state.alerts.map((a) => (a.id === action.alertId ? { ...a, acknowledged: true } : a)),
      }

    case "acknowledgeAllCritical":
      return {
        ...state,
        alerts: state.alerts.map((a) =>
          a.severity === "critical" && !a.acknowledged ? { ...a, acknowledged: true } : a,
        ),
      }

    case "muteModel":
      return {
        ...state,
        models: state.models.map((m) => (m.id === action.modelId ? { ...m, muted: true } : m)),
      }

    case "unmuteModel":
      return {
        ...state,
        models: state.models.map((m) => (m.id === action.modelId ? { ...m, muted: false } : m)),
      }

    case "startIncident": {
      if (state.incident) return state
      const healthy = state.models.filter((m) => m.status === "healthy")
      if (healthy.length === 0) return state
      const target = healthy[Math.floor(Math.random() * healthy.length)]
      const startedAtEpoch = Date.now()
      const record: IncidentRecord = {
        id: `incident-${target.id}-${startedAtEpoch}`,
        modelId: target.id,
        startedAt: new Date(startedAtEpoch).toISOString(),
        resolvedAt: null,
        phase: "degrading",
        peakP95Ms: target.p95Ms,
        alertIds: [],
      }
      return {
        ...state,
        incident: {
          modelId: target.id,
          tick: 0,
          startedAt: startedAtEpoch,
          baseP95Ms: target.p95Ms,
          baseErrorRate: target.errorRate,
          baseRpm: target.rpm,
        },
        incidentLog: [record, ...state.incidentLog].slice(0, 50),
      }
    }

    case "hydrate": {
      const envChanged = action.env !== state.env
      const freshForEnv = envChanged
        ? seedForEnv(action.env)
        : {
            models: state.models,
            alerts: state.alerts,
            timeseries: state.timeseries,
            modelHistory: state.modelHistory,
            incidentLog: state.incidentLog,
          }
      const base = { ...state, env: action.env, ...freshForEnv }
      const applied = applyPersisted(base, action.ackedAlertIds, action.mutedModelIds)
      const merged = { ...base, ...applied }
      if (!envChanged) return merged
      return {
        ...merged,
        frames: [buildFrame(state.updatedAt, merged.models, merged.alerts, merged.timeseries, merged.modelHistory)],
      }
    }

    default:
      return state
  }
}

export function useLiveOps() {
  const [state, dispatch] = useReducer(opsReducer, undefined, initOpsState)
  const [pingEnabled, setPingEnabledState] = useState(false)

  // Hydrate from localStorage once on mount
  useEffect(() => {
    const persisted = loadPersisted()
    dispatch({
      type: "hydrate",
      ackedAlertIds: persisted.ackedAlertIds,
      mutedModelIds: persisted.mutedModelIds,
      env: persisted.env,
    })
    setPingEnabledState(persisted.pingEnabled)
  }, [])

  // Persist acks, mutes, env, and ping preference whenever they change
  useEffect(() => {
    const ackedAlertIds = state.alerts.filter((a) => a.acknowledged).map((a) => a.id)
    const mutedModelIds = state.models.filter((m) => m.muted).map((m) => m.id)
    savePersisted({ ackedAlertIds, mutedModelIds, env: state.env, pingEnabled })
  }, [state.alerts, state.models, state.env, pingEnabled])

  const togglePing = useCallback(() => {
    setPingEnabledState((v) => !v)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS)
    return () => window.clearInterval(id)
  }, [])

  const acknowledgeAlert = useCallback((alertId: string) => {
    dispatch({ type: "acknowledgeAlert", alertId })
  }, [])

  const acknowledgeAllCritical = useCallback(() => {
    dispatch({ type: "acknowledgeAllCritical" })
  }, [])

  const muteModel = useCallback((modelId: string) => {
    dispatch({ type: "muteModel", modelId })
  }, [])

  const unmuteModel = useCallback((modelId: string) => {
    dispatch({ type: "unmuteModel", modelId })
  }, [])

  const setEnv = useCallback((env: Env) => {
    dispatch({ type: "setEnv", env })
  }, [])

  const toggleEnv = useCallback(() => {
    dispatch({ type: "setEnv", env: state.env === "PROD" ? "STAGING" : "PROD" })
  }, [state.env])

  const startIncident = useCallback(() => {
    dispatch({ type: "startIncident" })
  }, [])

  const snapshot: OpsSnapshot = {
    models: state.models,
    alerts: state.alerts,
    timeseries: state.timeseries,
    kpis: deriveKpis(state.models, state.timeseries[state.timeseries.length - 1]),
    env: state.env,
    connected: state.connected,
    updatedAt: state.updatedAt,
    modelHistory: state.modelHistory,
  }

  return {
    ...snapshot,
    acknowledgeAlert,
    acknowledgeAllCritical,
    muteModel,
    unmuteModel,
    setEnv,
    toggleEnv,
    startIncident,
    activeIncident: state.incident,
    criticalPulseKey: state.criticalPulseKey,
    frames: state.frames,
    incidentLog: state.incidentLog,
    pingEnabled,
    togglePing,
  }
}

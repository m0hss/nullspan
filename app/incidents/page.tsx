"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useOps } from "@/components/nullspan/live-ops-provider"
import type { AlertEvent, IncidentPhase, IncidentRecord } from "@/lib/nullspan/types"

function phaseClass(phase: IncidentPhase): string {
  if (phase === "outage") return "border-red-500/60 text-red-400 bg-red-500/10"
  if (phase === "degrading" || phase === "recovering") return "border-amber-500/60 text-amber-400 bg-amber-500/10"
  return "border-neutral-700 text-neutral-400 bg-neutral-800"
}

function formatDuration(startIso: string, endIso: string | null): string {
  const start = new Date(startIso).getTime()
  const end = endIso ? new Date(endIso).getTime() : Date.now()
  const seconds = Math.max(0, Math.round((end - start) / 1000))
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const rem = seconds % 60
  return `${mins}m ${rem}s`
}

export default function IncidentsPage() {
  const { incidentLog, models, alerts, startIncident, activeIncident } = useOps()

  const { active, resolved } = useMemo(() => {
    const active = incidentLog.filter((r) => r.resolvedAt === null)
    const resolved = incidentLog.filter((r) => r.resolvedAt !== null)
    return { active, resolved }
  }, [incidentLog])

  const modelName = (modelId: string) => models.find((m) => m.id === modelId)?.name ?? modelId

  const trailFor = (record: IncidentRecord): AlertEvent[] =>
    record.alertIds
      .map((id) => alerts.find((a) => a.id === id))
      .filter((a): a is AlertEvent => Boolean(a))

  const IncidentRow = ({ record }: { record: IncidentRecord }) => {
    const trail = trailFor(record)
    const isActive = record.resolvedAt === null
    return (
      <div
        className={`border rounded p-4 ${
          isActive ? "border-red-500/50 bg-red-500/5 animate-pulse" : "border-neutral-800 bg-neutral-900"
        }`}
      >
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <Link href={`/models/${record.modelId}`} className="text-cyan-400 font-mono hover:underline">
              {modelName(record.modelId)}
            </Link>
            <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
              STARTED {new Date(record.startedAt).toLocaleTimeString("en-GB", { hour12: false })}
              {record.resolvedAt &&
                ` · RESOLVED ${new Date(record.resolvedAt).toLocaleTimeString("en-GB", { hour12: false })}`}
            </div>
          </div>
          <span className={`text-[10px] font-mono tracking-wider px-2 py-0.5 border rounded shrink-0 ${phaseClass(record.phase)}`}>
            {record.phase.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-6 text-xs text-neutral-400 font-mono mb-3">
          <span>DURATION {formatDuration(record.startedAt, record.resolvedAt)}</span>
          <span>PEAK P95 {record.peakP95Ms}ms</span>
        </div>
        {trail.length > 0 && (
          <div className="space-y-1.5">
            {trail.map((a) => (
              <div key={a.id} className="text-xs text-neutral-500 border-l-2 border-neutral-700 pl-2">
                <span className="text-neutral-600 font-mono">
                  {new Date(a.ts).toLocaleTimeString("en-GB", { hour12: false })}
                </span>{" "}
                {a.title}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-medium text-neutral-300 tracking-wider">INCIDENT LOG</h1>
        <Button
          size="sm"
          disabled={activeIncident !== null}
          onClick={startIncident}
          className="bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/20 text-xs tracking-wider disabled:opacity-40"
        >
          {activeIncident ? "INCIDENT ACTIVE" : "SIMULATE INCIDENT"}
        </Button>
      </div>

      {incidentLog.length === 0 && (
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="py-16 text-center space-y-4">
            <div className="text-neutral-500 text-sm tracking-wider">NO INCIDENTS RECORDED</div>
            <Button
              size="sm"
              onClick={startIncident}
              className="bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/20 text-xs tracking-wider"
            >
              SIMULATE INCIDENT
            </Button>
          </CardContent>
        </Card>
      )}

      {active.length > 0 && (
        <div>
          <div className="text-[10px] text-neutral-500 tracking-wider mb-3">ACTIVE</div>
          <div className="space-y-3">
            {active.map((r) => (
              <IncidentRow key={r.id} record={r} />
            ))}
          </div>
        </div>
      )}

      {resolved.length > 0 && (
        <div>
          <div className="text-[10px] text-neutral-500 tracking-wider mb-3">RESOLVED</div>
          <div className="space-y-3">
            {resolved.map((r) => (
              <IncidentRow key={r.id} record={r} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

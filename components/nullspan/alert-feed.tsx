"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { AlertEvent, AlertSeverity } from "@/lib/nullspan/types"

type FilterMode = AlertSeverity | "all"

type AlertFeedProps = {
  alerts: AlertEvent[]
  onAcknowledge: (id: string) => void
  onSelectModel?: (modelId: string) => void
  disabled?: boolean
}

function severityClass(severity: AlertSeverity) {
  if (severity === "critical") return "border-red-500 text-red-400"
  if (severity === "warn") return "border-amber-500 text-amber-400"
  return "border-cyan-500 text-cyan-400"
}

function severityActiveClass(severity: FilterMode) {
  if (severity === "critical") return "text-red-400 bg-neutral-800"
  if (severity === "warn") return "text-amber-400 bg-neutral-800"
  if (severity === "info") return "text-cyan-400 bg-neutral-800"
  return "text-white bg-neutral-800"
}

export function AlertFeed({ alerts, onAcknowledge, onSelectModel, disabled = false }: AlertFeedProps) {
  const [filter, setFilter] = useState<FilterMode>("all")
  const [hideAcked, setHideAcked] = useState(false)

  const counts = useMemo(() => ({
    critical: alerts.filter((a) => a.severity === "critical").length,
    warn: alerts.filter((a) => a.severity === "warn").length,
    info: alerts.filter((a) => a.severity === "info").length,
  }), [alerts])

  const visible = useMemo(() => {
    let result = alerts
    if (filter !== "all") result = result.filter((a) => a.severity === filter)
    if (hideAcked) result = result.filter((a) => !a.acknowledged)
    return result
  }, [alerts, filter, hideAcked])

  const FILTERS: { mode: FilterMode; label: string; count?: number }[] = [
    { mode: "all",      label: "ALL" },
    { mode: "critical", label: "CRIT",  count: counts.critical },
    { mode: "warn",     label: "WARN",  count: counts.warn },
    { mode: "info",     label: "INFO",  count: counts.info },
  ]

  return (
    <Card className="bg-neutral-900 border-neutral-700 flex-1 min-h-0 flex flex-col max-h-[min(28rem,50vh)] lg:max-h-none">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-sm font-medium text-neutral-300 tracking-wider mb-2">ALERT FEED</CardTitle>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map(({ mode, label, count }) => (
            <Button
              key={mode}
              size="sm"
              variant="ghost"
              onClick={() => setFilter(mode)}
              aria-pressed={filter === mode}
              className={`h-6 text-[10px] px-2 tracking-wider ${
                filter === mode ? severityActiveClass(mode) : "text-neutral-500"
              }`}
            >
              {label}{count !== undefined && count > 0 ? ` ${count}` : ""}
            </Button>
          ))}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setHideAcked((v) => !v)}
            aria-pressed={hideAcked}
            className={`h-6 text-[10px] px-2 tracking-wider ml-auto ${
              hideAcked ? "text-neutral-300 bg-neutral-800" : "text-neutral-500"
            }`}
          >
            HIDE ACKED
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 p-6 pt-0">
        <div className="space-y-3 h-full overflow-y-auto pr-2 scrollbar-dark">
          {visible.length === 0 && (
            <div className="text-xs text-neutral-500 py-8 text-center tracking-wider">
              {alerts.length === 0 ? "NO ACTIVE INCIDENTS" : "NO INCIDENTS MATCH FILTER"}
            </div>
          )}
          {visible.map((alert) => (
            <div
              key={alert.id}
              className={`text-xs border-l-2 pl-3 p-2 rounded transition-colors ${severityClass(alert.severity)} ${
                alert.acknowledged ? "opacity-50 bg-neutral-900" : "bg-neutral-800/60 hover:bg-neutral-800"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  className="text-left flex-1"
                  onClick={() => alert.modelId && onSelectModel?.(alert.modelId)}
                >
                  <div className="text-neutral-500 font-mono mb-1">
                    {new Date(alert.ts).toLocaleTimeString("en-GB", { hour12: false })} · {alert.severity.toUpperCase()}
                  </div>
                  <div className="text-white font-medium mb-1">{alert.title}</div>
                  <div className="text-neutral-400">{alert.detail}</div>
                </button>
                {!alert.acknowledged && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={disabled}
                    title={disabled ? "Return to live to acknowledge" : undefined}
                    className="h-7 shrink-0 text-[10px] text-neutral-400 hover:text-cyan-400 disabled:opacity-40"
                    onClick={() => onAcknowledge(alert.id)}
                  >
                    {disabled ? "REPLAY" : "ACK"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

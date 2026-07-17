"use client"

import { Bell, BellOff } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatPct } from "@/lib/nullspan/format"
import { computeSloBurn, sloBurnColor } from "@/lib/nullspan/slo"
import type { ModelHistoryPoint, ModelNode, ModelStatus } from "@/lib/nullspan/types"

type ModelMeshProps = {
  models: ModelNode[]
  modelHistory: Record<string, ModelHistoryPoint[]>
  selectedId?: string | null
  onSelect: (model: ModelNode) => void
  onMute: (modelId: string) => void
  onUnmute: (modelId: string) => void
}

function Sparkline({ points, status }: { points: ModelHistoryPoint[]; status: ModelStatus }) {
  if (points.length < 2) return <span className="text-neutral-700 text-xs">—</span>

  const W = 80
  const H = 24
  const vals = points.map((p) => p.p95Ms)
  const min = Math.min(...vals)
  const max = Math.max(...vals)

  const pts = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * W
      const y = max === min ? H / 2 : H - ((p.p95Ms - min) / (max - min)) * (H - 4) - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")

  const stroke =
    status === "healthy" ? "#00f0ff" : status === "degraded" ? "#fbbf24" : "#f87171"

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function statusDot(status: ModelStatus) {
  if (status === "healthy") return "bg-cyan-400"
  if (status === "degraded") return "bg-amber-400"
  return "bg-red-500"
}

function SloBurnBar({ burnPct }: { burnPct: number }) {
  const color = sloBurnColor(burnPct)
  const width = Math.min(100, burnPct)
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="font-mono tabular-nums" style={{ color }}>
        {burnPct}%
      </span>
      <div className="w-14 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-[width]"
          style={{ width: `${width}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}

export function ModelMesh({ models, modelHistory, selectedId, onSelect, onMute, onUnmute }: ModelMeshProps) {
  return (
    <Card className="bg-neutral-900 border-neutral-700">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-neutral-300 tracking-wider">MODEL MESH</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-auto max-h-[min(28rem,50vh)] lg:max-h-[min(32rem,55vh)] scrollbar-dark">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-y border-neutral-800 text-neutral-500 tracking-wider">
                <th className="text-left font-medium px-4 py-2">MODEL</th>
                <th className="text-left font-medium px-4 py-2 hidden lg:table-cell">PROVIDER</th>
                <th className="text-right font-medium px-4 py-2">RPM</th>
                <th className="text-right font-medium px-4 py-2">P95</th>
                <th className="text-right font-medium px-4 py-2 hidden lg:table-cell">P95 TREND</th>
                <th className="text-right font-medium px-4 py-2">COST 24H</th>
                <th className="text-right font-medium px-4 py-2">ERROR</th>
                <th className="text-right font-medium px-4 py-2 hidden lg:table-cell">SLO BURN</th>
                <th className="w-12 px-2 py-2" aria-label="Mute" />
              </tr>
            </thead>
            <tbody>
              {models.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-neutral-500 tracking-wider">
                    NO MODELS ONLINE
                  </td>
                </tr>
              )}
              {models.map((model) => (
                <tr
                  key={model.id}
                  onClick={() => onSelect(model)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      onSelect(model)
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={selectedId === model.id}
                  className={`border-b border-neutral-800 cursor-pointer transition-colors hover:bg-neutral-800/80 focus:outline-none focus-visible:bg-neutral-800/80 focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                    selectedId === model.id ? "bg-neutral-800" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${statusDot(model.status)} ${model.status !== "down" ? "animate-pulse" : ""}`} />
                      <div>
                        <div className="text-white font-mono">{model.name}</div>
                        <div className="text-neutral-500 uppercase tracking-wider">
                          {model.status}
                          {model.muted ? " · muted" : ""}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-neutral-400 font-mono hidden lg:table-cell">{model.provider}</td>
                  <td className="px-4 py-3 text-right text-white font-mono tabular-nums">{model.rpm}</td>
                  <td className="px-4 py-3 text-right text-white font-mono tabular-nums">{model.p95Ms}ms</td>
                  <td className="px-4 py-3 text-right hidden lg:table-cell">
                    <div className="flex justify-end">
                      <Sparkline points={modelHistory[model.id] ?? []} status={model.status} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-white font-mono tabular-nums">
                    ${model.costUsd24h.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-white font-mono tabular-nums">{formatPct(model.errorRate)}</td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <SloBurnBar burnPct={computeSloBurn(model, modelHistory[model.id] ?? []).worstBurnPct} />
                  </td>
                  <td className="px-2 py-3 text-center">
                    <button
                      type="button"
                      aria-label={model.muted ? "Unmute alerts" : "Mute alerts"}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (model.muted) onUnmute(model.id)
                        else onMute(model.id)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation()
                          e.preventDefault()
                          if (model.muted) onUnmute(model.id)
                          else onMute(model.id)
                        }
                      }}
                      className={`inline-flex items-center justify-center min-h-9 min-w-9 p-2 rounded transition-colors hover:bg-neutral-700 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                        model.muted ? "text-neutral-600" : "text-neutral-400 hover:text-amber-400"
                      }`}
                    >
                      {model.muted ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

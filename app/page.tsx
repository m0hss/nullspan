"use client"

import { useCallback, useMemo, useState } from "react"
import { AlertFeed } from "@/components/nullspan/alert-feed"
import { useSetReplaying } from "@/components/nullspan/app-frame"
import { CostBreakdown } from "@/components/nullspan/cost-breakdown"
import { useOps } from "@/components/nullspan/live-ops-provider"
import { KpiStrip } from "@/components/nullspan/kpi-strip"
import { MainChart } from "@/components/nullspan/main-chart"
import { ModelDrawer } from "@/components/nullspan/model-drawer"
import { ModelMesh } from "@/components/nullspan/model-mesh"
import { TimelineScrubber } from "@/components/nullspan/timeline-scrubber"
import { deriveKpis } from "@/lib/nullspan/live"
import type { ModelNode } from "@/lib/nullspan/types"

export default function NullspanCommandDeck() {
  const { models, alerts, timeseries, kpis, modelHistory, acknowledgeAlert, muteModel, unmuteModel, frames } = useOps()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // null = live. Otherwise an index into `frames` — the tick keeps running in the
  // background while scrubbed, so replay never falls behind when you jump back to live.
  const [viewFrameIndex, setViewFrameIndex] = useState<number | null>(null)

  const isReplaying = viewFrameIndex !== null
  useSetReplaying(isReplaying)

  const lastFrameIndex = Math.max(0, frames.length - 1)
  const clampedFrameIndex = viewFrameIndex === null ? lastFrameIndex : Math.min(viewFrameIndex, lastFrameIndex)
  const activeFrame = frames[clampedFrameIndex]

  const displayed = useMemo(() => {
    if (!isReplaying || !activeFrame) {
      return { models, alerts, timeseries, modelHistory, kpis }
    }
    return {
      models: activeFrame.models,
      alerts: activeFrame.alerts,
      timeseries: activeFrame.timeseries,
      modelHistory: activeFrame.modelHistory,
      kpis: deriveKpis(activeFrame.models, activeFrame.timeseries[activeFrame.timeseries.length - 1]),
    }
  }, [isReplaying, activeFrame, models, alerts, timeseries, modelHistory, kpis])

  const selectedModel = useMemo(
    () => displayed.models.find((m) => m.id === selectedId) ?? null,
    [displayed.models, selectedId],
  )

  const handleScrub = useCallback((index: number) => setViewFrameIndex(index), [])
  const handlePause = useCallback(() => setViewFrameIndex(lastFrameIndex), [lastFrameIndex])
  const handleGoLive = useCallback(() => setViewFrameIndex(null), [])

  const openModel = useCallback((model: ModelNode) => {
    setSelectedId(model.id)
    setDrawerOpen(true)
  }, [])

  const openModelById = useCallback(
    (modelId: string) => {
      const model = displayed.models.find((m) => m.id === modelId)
      if (model) openModel(model)
    },
    [displayed.models, openModel],
  )

  return (
    <>
      <div className="p-3 sm:p-6 space-y-6">
        <KpiStrip kpis={displayed.kpis} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <MainChart timeseries={displayed.timeseries} />
            <TimelineScrubber
              frames={frames}
              viewFrameIndex={viewFrameIndex}
              onScrub={handleScrub}
              onPause={handlePause}
              onGoLive={handleGoLive}
            />
            <ModelMesh
              models={displayed.models}
              modelHistory={displayed.modelHistory}
              selectedId={selectedId}
              onSelect={openModel}
              onMute={muteModel}
              onUnmute={unmuteModel}
            />
          </div>
          <div className="lg:col-span-4 lg:sticky lg:top-6 lg:h-[calc(100dvh-10rem)] flex flex-col gap-6">
            <div className="shrink-0">
              <CostBreakdown models={displayed.models} />
            </div>
            <AlertFeed
              alerts={displayed.alerts}
              onAcknowledge={acknowledgeAlert}
              onSelectModel={openModelById}
              disabled={isReplaying}
            />
          </div>
        </div>
      </div>

      <ModelDrawer
        model={selectedModel}
        alerts={displayed.alerts}
        history={selectedModel ? (displayed.modelHistory[selectedModel.id] ?? []) : []}
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open)
          if (!open) setSelectedId(null)
        }}
        onMute={muteModel}
        onUnmute={unmuteModel}
        onAcknowledge={acknowledgeAlert}
        disabled={isReplaying}
      />
    </>
  )
}

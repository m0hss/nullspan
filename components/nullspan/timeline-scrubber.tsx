"use client"

import { Pause, Play } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { DeckFrame } from "@/lib/nullspan/types"

type TimelineScrubberProps = {
  frames: DeckFrame[]
  viewFrameIndex: number | null
  onScrub: (index: number) => void
  onPause: () => void
  onGoLive: () => void
}

function formatFrameTime(t: string) {
  return new Date(t).toLocaleTimeString("en-GB", { hour12: false })
}

export function TimelineScrubber({ frames, viewFrameIndex, onScrub, onPause, onGoLive }: TimelineScrubberProps) {
  const lastIndex = Math.max(0, frames.length - 1)
  const isLive = viewFrameIndex === null
  const activeIndex = isLive ? lastIndex : Math.min(viewFrameIndex, lastIndex)
  const activeFrame = frames[activeIndex]

  return (
    <Card className="bg-neutral-900 border-neutral-700">
      <CardContent className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center justify-between gap-3 sm:contents">
            <button
              type="button"
              onClick={isLive ? onPause : onGoLive}
              aria-label={isLive ? "Pause and scrub history" : "Return to live"}
              className={`flex items-center gap-2 shrink-0 text-[10px] font-mono tracking-wider px-2.5 py-1.5 border rounded transition-colors ${
                isLive
                  ? "border-neutral-700 text-neutral-400 hover:text-cyan-400 hover:border-cyan-500/40"
                  : "border-amber-500/50 text-amber-400 bg-amber-500/10 animate-pulse"
              }`}
            >
              {isLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {isLive ? "PAUSE" : "LIVE \u2192"}
            </button>

            <div className="shrink-0 text-right w-24 sm:order-last">
              <div className={`text-xs font-mono tabular-nums ${isLive ? "text-cyan-400" : "text-amber-400"}`}>
                {activeFrame ? formatFrameTime(activeFrame.t) : "--:--:--"}
              </div>
              <div className="text-[10px] text-neutral-600 tracking-wider">
                {isLive ? "LIVE" : `T-${lastIndex - activeIndex}`}
              </div>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={lastIndex}
            step={1}
            value={activeIndex}
            disabled={lastIndex === 0}
            onChange={(e) => onScrub(Number(e.target.value))}
            aria-label="Scrub deck history"
            className="w-full sm:flex-1 h-1.5 rounded-full bg-neutral-800 accent-cyan-400 disabled:opacity-40"
          />
        </div>
      </CardContent>
    </Card>
  )
}

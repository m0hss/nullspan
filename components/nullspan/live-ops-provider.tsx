"use client"

import { createContext, useContext, type ReactNode } from "react"
import { useLiveOps } from "@/lib/nullspan/use-live-ops"

type LiveOps = ReturnType<typeof useLiveOps>

const LiveOpsContext = createContext<LiveOps | null>(null)

/**
 * Owns the single `useLiveOps()` instance above the router so the simulation
 * (tick, frame buffer, alerts, persistence) survives navigation between pages.
 */
export function LiveOpsProvider({ children }: { children: ReactNode }) {
  const ops = useLiveOps()
  return <LiveOpsContext.Provider value={ops}>{children}</LiveOpsContext.Provider>
}

export function useOps(): LiveOps {
  const ctx = useContext(LiveOpsContext)
  if (!ctx) throw new Error("useOps must be used within a LiveOpsProvider")
  return ctx
}

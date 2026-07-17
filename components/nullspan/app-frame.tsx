"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { CommandPalette, type PaletteAction } from "@/components/nullspan/command-palette"
import { NullspanShell } from "@/components/nullspan/nullspan-shell"
import { useOps } from "@/components/nullspan/live-ops-provider"
import { useCriticalPing } from "@/lib/nullspan/use-critical-ping"

// Bridges the deck page's replay state up to the shell header badge, which is
// rendered by AppFrame one level above the routed page content.
const ReplayContext = createContext<{ setIsReplaying: (v: boolean) => void } | null>(null)

export function useSetReplaying(value: boolean) {
  const ctx = useContext(ReplayContext)
  useEffect(() => {
    ctx?.setIsReplaying(value)
    return () => ctx?.setIsReplaying(false)
  }, [ctx, value])
}

export function AppFrame({ children }: { children: ReactNode }) {
  const router = useRouter()
  const {
    models,
    env,
    connected,
    updatedAt,
    kpis,
    activeIncident,
    acknowledgeAllCritical,
    muteModel,
    unmuteModel,
    toggleEnv,
    startIncident,
    criticalPulseKey,
    pingEnabled,
    togglePing,
  } = useOps()

  useCriticalPing(criticalPulseKey, pingEnabled)

  // Default collapsed for mobile SSR/first paint; expand on md+ after mount
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [isReplaying, setIsReplaying] = useState(false)
  // Stable SSR placeholder — real UTC clock only after mount (avoids hydration mismatch)
  const [clock, setClock] = useState("--:--:-- UTC")

  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setSidebarCollapsed(false)
    }
  }, [])

  useEffect(() => {
    const format = () =>
      new Date().toLocaleTimeString("en-GB", { hour12: false, timeZone: "UTC" }) + " UTC"
    setClock(format())
    const id = window.setInterval(() => setClock(format()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const openModel = useCallback((modelId: string) => router.push(`/models/${modelId}`), [router])

  const paletteActions = useMemo((): PaletteAction[] => [
    ...models.map((m) => ({
      id: `open-${m.id}`,
      label: `OPEN ${m.name.toUpperCase()}`,
      group: "MODELS",
      run: () => openModel(m.id),
    })),
    ...models.map((m) => ({
      id: `mute-${m.id}`,
      label: m.muted ? `UNMUTE ${m.name.toUpperCase()}` : `MUTE ${m.name.toUpperCase()}`,
      group: "MODELS",
      run: () => (m.muted ? unmuteModel(m.id) : muteModel(m.id)),
    })),
    {
      id: "ack-all-critical",
      label: "ACK ALL CRITICALS",
      group: "ALERTS",
      run: acknowledgeAllCritical,
    },
    {
      id: "toggle-env",
      label: `SWITCH TO ${env === "PROD" ? "STAGING" : "PROD"}`,
      group: "SYSTEM",
      run: toggleEnv,
    },
    {
      id: "simulate-incident",
      label: activeIncident ? "INCIDENT ACTIVE (in progress)" : "SIMULATE INCIDENT",
      group: "SYSTEM",
      run: startIncident,
    },
    {
      id: "goto-deck",
      label: "GO TO COMMAND DECK",
      group: "NAVIGATE",
      run: () => router.push("/"),
    },
    {
      id: "goto-incidents",
      label: "GO TO INCIDENTS",
      group: "NAVIGATE",
      run: () => router.push("/incidents"),
    },
    {
      id: "goto-costs",
      label: "GO TO COSTS",
      group: "NAVIGATE",
      run: () => router.push("/costs"),
    },
    {
      id: "goto-slos",
      label: "GO TO SLOS",
      group: "NAVIGATE",
      run: () => router.push("/slos"),
    },
  ], [models, env, activeIncident, router, openModel, muteModel, unmuteModel, acknowledgeAllCritical, toggleEnv, startIncident])

  return (
    <ReplayContext.Provider value={{ setIsReplaying }}>
      <NullspanShell
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
        env={env}
        onToggleEnv={toggleEnv}
        connected={connected}
        updatedAt={updatedAt}
        kpis={kpis}
        clock={clock}
        activeIncident={activeIncident !== null}
        onStartIncident={startIncident}
        criticalPulseKey={criticalPulseKey}
        pingEnabled={pingEnabled}
        onTogglePing={togglePing}
        isReplaying={isReplaying}
        onOpenPalette={() => setPaletteOpen(true)}
      >
        {children}
        <CommandPalette actions={paletteActions} open={paletteOpen} onOpenChange={setPaletteOpen} />
      </NullspanShell>
    </ReplayContext.Provider>
  )
}

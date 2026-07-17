"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Activity, AlertTriangle, ChevronRight, DollarSign, Gauge, Menu, Radio, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CriticalFlash } from "@/components/nullspan/critical-flash"
import type { OpsKpis } from "@/lib/nullspan/types"

const NAV_ITEMS = [
  { href: "/", label: "COMMAND DECK", icon: Activity },
  { href: "/incidents", label: "INCIDENTS", icon: AlertTriangle },
  { href: "/costs", label: "COSTS", icon: DollarSign },
  { href: "/slos", label: "SLOS", icon: Gauge },
] as const

function activeNavLabel(pathname: string): string {
  const match = [...NAV_ITEMS].sort((a, b) => b.href.length - a.href.length).find(
    (item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)),
  )
  if (match) return match.label
  if (pathname.startsWith("/models/")) return "MODEL DETAIL"
  return "COMMAND DECK"
}

type NullspanShellProps = {
  children: ReactNode
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  env: "PROD" | "STAGING"
  onToggleEnv: () => void
  connected: boolean
  updatedAt: string
  kpis: OpsKpis
  clock: string
  activeIncident: boolean
  onStartIncident: () => void
  criticalPulseKey: string | null
  pingEnabled: boolean
  onTogglePing: () => void
  isReplaying?: boolean
  onOpenPalette?: () => void
}

export function NullspanShell({
  children,
  sidebarCollapsed,
  onToggleSidebar,
  env,
  onToggleEnv,
  connected,
  updatedAt,
  kpis,
  clock,
  activeIncident,
  onStartIncident,
  criticalPulseKey,
  pingEnabled,
  onTogglePing,
  isReplaying = false,
  onOpenPalette,
}: NullspanShellProps) {
  const isProd = env === "PROD"
  const pathname = usePathname()

  // Mobile: fixed drawer that slides from the left.
  // md+: in-flow rail (collapsed = icon-only width).
  const asideClass = [
    "flex flex-col bg-neutral-900 border-r border-neutral-700 z-50 h-full",
    "fixed md:relative w-72",
    "transition-[transform,width] duration-300 ease-out will-change-transform",
    sidebarCollapsed
      ? "-translate-x-full md:translate-x-0 md:w-16"
      : "translate-x-0",
  ].join(" ")

  return (
    <div className="flex h-dvh">
      <CriticalFlash pulseKey={criticalPulseKey} />
      <aside className={asideClass}>
        <div className={sidebarCollapsed ? "p-2" : "p-4"}>
          <div className={`flex items-center mb-8 ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            <div className={sidebarCollapsed ? "hidden" : "block"}>
              <h1 className="text-cyan-400 font-bold text-lg tracking-wider">NULLSPAN</h1>
              <p className="text-neutral-500 text-xs">AI OPS COMMAND CENTER</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className="text-neutral-400 hover:text-cyan-400 hover:bg-neutral-800 shrink-0"
              aria-label="Toggle sidebar"
            >
              <ChevronRight
                className={`w-4 h-4 transition-transform ${sidebarCollapsed ? "" : "rotate-180"}`}
              />
            </Button>
          </div>

          <nav className="space-y-2 px-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => {
                    // Close mobile drawer after navigating
                    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
                      if (!sidebarCollapsed) onToggleSidebar()
                    }
                  }}
                  className={`w-full flex items-center rounded transition-colors ${
                    isActive ? "bg-cyan-500 text-black" : "text-neutral-400 hover:bg-neutral-800 hover:text-cyan-400"
                  } ${sidebarCollapsed ? "justify-center p-2" : "gap-3 p-3"}`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  {!sidebarCollapsed && <span className="text-sm font-medium">{label}</span>}
                </Link>
              )
            })}
          </nav>

          {!sidebarCollapsed && (
            <div className="mt-8 p-4 bg-neutral-800 border border-neutral-700 rounded">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className={`w-2 h-2 rounded-full ${connected ? "bg-cyan-400 animate-pulse" : "bg-red-500"}`}
                />
                <span className="text-xs text-white">{connected ? "LINK LIVE" : "LINK DOWN"}</span>
              </div>
              <div className="text-xs text-neutral-500 space-y-1 font-mono">
                <div>ENV: {env}</div>
                <div>ACTIVE MODELS: {kpis.activeModels}</div>
                <div>RPM: {kpis.requestsPerMin}</div>
              </div>
            </div>
          )}
        </div>
      </aside>

      <div
        className={`fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-300 ease-out ${
          sidebarCollapsed ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
        onClick={onToggleSidebar}
        aria-hidden={sidebarCollapsed}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-neutral-800 border-b border-neutral-700 flex items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className="md:hidden text-neutral-400 hover:text-cyan-400 hover:bg-neutral-800 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </Button>
            <div className="text-sm text-neutral-400 min-w-0 truncate">
              NULLSPAN / <span className="text-cyan-400">{activeNavLabel(pathname)}</span>
            </div>
            <button
              type="button"
              onClick={onToggleEnv}
              aria-label={`Switch to ${isProd ? "STAGING" : "PROD"} environment`}
              title={`Switch to ${isProd ? "STAGING" : "PROD"}`}
              className={`shrink-0 text-[10px] font-mono tracking-wider px-2 py-0.5 border rounded transition-colors ${
                isProd
                  ? "border-cyan-500/40 text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20"
                  : "border-amber-500/40 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
              }`}
            >
              {env}
            </button>
            {isReplaying && (
              <span className="shrink-0 text-[10px] font-mono tracking-wider px-2 py-0.5 border border-amber-500/40 text-amber-400 bg-amber-500/10 rounded animate-pulse">
                REPLAY
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onTogglePing}
              aria-label={pingEnabled ? "Disable critical alert ping" : "Enable critical alert ping"}
              title={pingEnabled ? "Disable critical alert ping" : "Enable critical alert ping"}
              className={`p-1.5 rounded border transition-colors ${
                pingEnabled
                  ? "border-cyan-500/40 text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20"
                  : "border-neutral-700 text-neutral-500 hover:text-neutral-300"
              }`}
            >
              {pingEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onStartIncident}
              disabled={activeIncident}
              aria-label={activeIncident ? "Incident in progress" : "Simulate an incident"}
              className={`text-[10px] font-mono tracking-wider px-2 py-0.5 border rounded transition-colors disabled:cursor-not-allowed ${
                activeIncident
                  ? "border-red-500/70 text-red-400 bg-red-500/15 animate-pulse"
                  : "border-red-500/50 text-red-400 bg-red-500/10 hover:border-red-500/70 hover:bg-red-500/15"
              }`}
            >
              <span className="sm:hidden">{activeIncident ? "ACTIVE" : "INCIDENT"}</span>
              <span className="hidden sm:inline">{activeIncident ? "INCIDENT ACTIVE" : "SIMULATE INCIDENT"}</span>
            </button>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Radio className={`w-3.5 h-3.5 shrink-0 ${connected ? "text-cyan-400" : "text-red-500"}`} />
              <span className="font-mono tabular-nums">{clock}</span>
            </div>
            {onOpenPalette && (
              <button
                type="button"
                onClick={onOpenPalette}
                aria-label="Open command palette"
                className="md:hidden text-[10px] font-mono tracking-wider px-1.5 py-0.5 border border-neutral-700 rounded text-neutral-500 hover:text-cyan-400 hover:border-cyan-500/40"
              >
                CMD
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-0.5 text-[10px] text-neutral-600 font-mono border border-neutral-700 rounded px-1 py-0.5">
              ⌘K
            </kbd>
            <div className="text-xs text-neutral-500 font-mono hidden sm:block" suppressHydrationWarning>
              LAST TICK: {new Date(updatedAt).toLocaleTimeString("en-GB", { hour12: false })}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}

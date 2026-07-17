"use client"

import { useEffect, useRef } from "react"

let sharedContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!sharedContext) sharedContext = new Ctor()
  return sharedContext
}

function playBlip() {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === "suspended") ctx.resume()

  const now = ctx.currentTime
  const tones = [880, 660]
  tones.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.value = freq
    const start = now + i * 0.12
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.18, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.14)
  })
}

/**
 * Plays a short two-tone blip when pulseKey changes, if enabled. AudioContext is
 * only created/resumed after a user gesture, so autoplay policies never block it —
 * ping just silently stays queued until the user has interacted with the page.
 */
export function useCriticalPing(pulseKey: string | null, enabled: boolean) {
  const lastKey = useRef<string | null>(null)
  const unlockedRef = useRef(false)

  useEffect(() => {
    function unlock() {
      unlockedRef.current = true
      getAudioContext()?.resume()
    }
    window.addEventListener("pointerdown", unlock, { once: true })
    window.addEventListener("keydown", unlock, { once: true })
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [])

  useEffect(() => {
    if (!pulseKey || pulseKey === lastKey.current) return
    lastKey.current = pulseKey
    if (!enabled || !unlockedRef.current) return
    playBlip()
  }, [pulseKey, enabled])
}

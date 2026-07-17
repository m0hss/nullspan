"use client"

import { useEffect, useState } from "react"

type CriticalFlashProps = {
  pulseKey: string | null
}

/**
 * A restrained, one-shot red flash on the shell border when a new critical alert lands.
 * Never loops — the parent hook already throttles how often pulseKey changes.
 */
export function CriticalFlash({ pulseKey }: CriticalFlashProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!pulseKey) return
    setVisible(true)
    const id = window.setTimeout(() => setVisible(false), 1300)
    return () => window.clearTimeout(id)
  }, [pulseKey])

  if (!visible) return null

  return (
    <div
      key={pulseKey}
      className="pointer-events-none fixed inset-0 z-[100] animate-critical-flash"
      aria-hidden="true"
    />
  )
}

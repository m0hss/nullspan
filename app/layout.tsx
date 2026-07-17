import type React from "react"
import type { Metadata } from "next"
import { Geist_Mono as GeistMono } from "next/font/google"
import { AppFrame } from "@/components/nullspan/app-frame"
import { LiveOpsProvider } from "@/components/nullspan/live-ops-provider"
import "./globals.css"

const geistMono = GeistMono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Nullspan — AI Ops Command Center",
  description: "Cyberpunk AI Ops command center for latency, cost, model health, and incidents.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${geistMono.className} bg-black text-white antialiased`}>
        <LiveOpsProvider>
          <AppFrame>{children}</AppFrame>
        </LiveOpsProvider>
      </body>
    </html>
  )
}

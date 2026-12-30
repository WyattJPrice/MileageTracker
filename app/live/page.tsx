import type { Metadata } from "next"
import { IBM_Plex_Sans } from "next/font/google"
import { LiveDashboard } from "@/components/live-dashboard"

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
})

export const metadata: Metadata = {
  title: "Live — Wyatt's Mileage",
}

export default function LivePage() {
  return (
    <div className={`${plexSans.variable} min-h-[100dvh]`}>
      <LiveDashboard />
    </div>
  )
}

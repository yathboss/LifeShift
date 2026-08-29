"use client"

import Link from "next/link"
import { Home } from "lucide-react"
import { RestartExperienceButton } from "@/components/experience/restart-experience-button"
import { Button } from "@/components/ui/button"

export function PresentationControls() {
  if (process.env.NEXT_PUBLIC_PRESENTATION_MODE !== "true") return null

  return (
    <aside aria-label="Presentation controls" className="fixed bottom-4 right-4 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-line bg-ink-soft/95 p-2 shadow-2xl backdrop-blur">
      <Button asChild size="icon" variant="secondary"><Link href="/" aria-label="Return to demo home"><Home className="size-4" /></Link></Button>
      <RestartExperienceButton href="/experience/founder-at-22" label="Reset demo" />
    </aside>
  )
}

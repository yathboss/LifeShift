"use client"

import Link from "next/link"
import { ArrowRight, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getSessionDestination } from "@/lib/simulation/session"
import { useSimulationStore } from "@/store/simulation-store"

export function ExperienceLaunchButton({ experienceId, slug }: { experienceId: string; slug: string }) {
  const playthrough = useSimulationStore((state) => state.playthrough)
  const destination = getSessionDestination(playthrough, experienceId, {
    enter: `/enter/${slug}`,
    play: `/play/${slug}`,
    results: `/results/${slug}`,
  })
  const label = destination.kind === "resume" ? "Resume this life" : destination.kind === "results" ? "View your results" : "Enter this life"

  return (
    <Button asChild size="lg" className="mt-9">
      <Link href={destination.href}>{destination.kind === "resume" ? <Play className="size-4" /> : null}{label} <ArrowRight className="size-4" /></Link>
    </Button>
  )
}

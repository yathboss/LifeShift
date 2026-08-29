import type { Playthrough } from "@/types/simulation"

interface SessionRoutes {
  enter: string
  play: string
  results: string
}

export function getSessionDestination(playthrough: Playthrough | null, experienceId: string, routes: SessionRoutes) {
  if (!playthrough || playthrough.experienceId !== experienceId || playthrough.status === "abandoned") {
    return { kind: "start" as const, href: routes.enter }
  }
  if (playthrough.status === "completed") return { kind: "results" as const, href: routes.results }
  return { kind: "resume" as const, href: routes.play }
}

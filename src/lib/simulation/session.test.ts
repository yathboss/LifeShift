import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { getSessionDestination } from "@/lib/simulation/session"
import { simulationEngine } from "@/lib/simulation/engine-v2"

const routes = {
  enter: "/enter/founder-at-22",
  play: "/play/founder-at-22",
  results: "/results/founder-at-22",
}

describe("experience session continuity", () => {
  it("starts when there is no matching save", () => {
    expect(getSessionDestination(null, founderScenario.id, routes)).toEqual({ kind: "start", href: routes.enter })
  })

  it("resumes an active matching save", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(getSessionDestination(playthrough, founderScenario.id, routes)).toEqual({ kind: "resume", href: routes.play })
  })

  it("sends a completed save to results instead of a dead player", () => {
    const playthrough = simulationEngine.start(founderScenario)
    playthrough.status = "completed"
    expect(getSessionDestination(playthrough, founderScenario.id, routes)).toEqual({ kind: "results", href: routes.results })
  })
})

import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { validateActionFeasibility } from "@/lib/ai/feasibility"
import { simulationEngine } from "@/lib/simulation/engine-v2"

describe("simulation-owned action feasibility", () => {
  it("rejects compensation the company cannot fund", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = validateActionFeasibility(
      {
        intent: "financial_compensation",
        target: "sarah",
        actions: ["offer_service_credit"],
        parameters: { amount: 50_000_000 },
        confidence: 0.98,
      },
      simulationEngine.getContext(playthrough, founderScenario),
    )

    expect(result.status).toBe("invalid")
    expect(result.reason).toMatch(/cash|afford/i)
    expect(result.optionId).toBeUndefined()
  })

  it("asks for clarification instead of guessing at low confidence", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = validateActionFeasibility(
      { intent: "unknown", actions: [], confidence: 0.31 },
      simulationEngine.getContext(playthrough, founderScenario),
    )

    expect(result.status).toBe("invalid")
    expect(result.clarification).toMatch(/leaning|choose|decision/i)
  })

  it("rejects an acquisition that does not exist", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = validateActionFeasibility(
      {
        intent: "company_sale",
        target: "google",
        actions: ["accept_acquisition"],
        parameters: { amount: 5_000_000_000 },
        confidence: 0.99,
      },
      simulationEngine.getContext(playthrough, founderScenario),
    )

    expect(result.status).toBe("invalid")
    expect(result.reason).toMatch(/offer|buyer/i)
  })

  it("maps a feasible natural action only to an available engine option", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = validateActionFeasibility(
      {
        intent: "investigate",
        target: "rohan",
        actions: ["request_root_cause"],
        confidence: 0.95,
      },
      simulationEngine.getContext(playthrough, founderScenario),
    )

    expect(result.status).toBe("valid")
    expect(result.optionId).toBe("investigate-incident")
  })
})

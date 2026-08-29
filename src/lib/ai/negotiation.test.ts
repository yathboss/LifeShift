import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { evaluateNegotiationProposal } from "@/lib/ai/negotiation"
import { simulationEngine } from "@/lib/simulation/engine-v2"

describe("deterministic negotiation evaluation", () => {
  it("accepts concrete customer recovery terms that fit the world", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = evaluateNegotiationProposal("sarah", {
      extensionDays: 30,
      serviceCreditPercent: 10,
      deadlineHours: 24,
    }, playthrough)

    expect(result.status).toBe("accepted")
  })

  it("counters investor terms when current leverage is weak", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = evaluateNegotiationProposal("vikram", {
      amount: 12_000_000,
      equityPercent: 12,
      boardSeat: "observer",
      vetoRights: false,
    }, playthrough)

    expect(result.status).toBe("counteroffer")
    expect(result.reason).toMatch(/leverage|equity|control/i)
  })

  it("rejects proposals whose cash cost exceeds company cash", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = evaluateNegotiationProposal("meera", { salaryIncrease: 2_000_000 }, playthrough)

    expect(result.status).toBe("rejected")
    expect(result.reason).toMatch(/cash|afford/i)
  })
})

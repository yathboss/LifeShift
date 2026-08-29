import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { buildActionContext, buildCharacterContext } from "@/lib/ai/context"
import { simulationEngine } from "@/lib/simulation/engine-v2"

describe("minimal AI context and character knowledge", () => {
  it("builds concise action context from visible state and allowed options", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const context = buildActionContext(playthrough, founderScenario)
    const serialized = JSON.stringify(context)

    expect(context.currentDecision.options.length).toBeGreaterThan(0)
    expect(context.resources.cash).toBe(founderScenario.initialState.company.cash)
    expect(serialized).not.toContain("rohanResentment")
    expect(serialized).not.toContain("investorDesperation")
  })

  it("keeps private and future information outside a character prompt", () => {
    const playthrough = simulationEngine.start(founderScenario)
    playthrough.worldState.flags.privateInvestorEmail = "Vikram will walk away tomorrow"
    const context = buildCharacterContext({
      characterId: "rohan",
      playthrough,
      scenario: founderScenario,
      messages: Array.from({ length: 15 }, (_, index) => ({
        id: `m-${index}`,
        role: index % 2 ? ("character" as const) : ("player" as const),
        content: `message ${index}`,
        timestamp: index,
      })),
      memory: { summary: "The founder asked about reliability.", importantFacts: ["A report was promised."] },
    })
    const serialized = JSON.stringify(context)

    expect(context.recentMessages).toHaveLength(10)
    expect(serialized).toContain("technical")
    expect(serialized).not.toContain("privateInvestorEmail")
    expect(serialized).not.toContain("walk away tomorrow")
  })

  it("grounds generated characters in validated runtime metadata", () => {
    const context = buildCharacterContext({
      characterId: "mentor-1",
      character: {
        id: "mentor-1",
        name: "Anika Rao",
        role: "Former manager",
        personality: ["direct", "supportive"],
        goals: ["help the protagonist decide deliberately"],
        concerns: ["an impulsive move"],
        communicationStyle: "Warm, concise, and specific.",
        knowledge: ["the role change described in the story"],
        relationshipStatePath: "",
      },
      playthrough: simulationEngine.start(founderScenario),
      scenario: founderScenario,
      messages: [],
      memory: { summary: "", importantFacts: [] },
    })

    expect(context.character.name).toBe("Anika Rao")
    expect(context.knownSituation.currentEvent).toBeTruthy()
    expect(JSON.stringify(context)).not.toContain("investorDesperation")
  })
})

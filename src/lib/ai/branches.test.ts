import { describe, expect, it } from "vitest"
import { z } from "zod"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { buildCharacterContext } from "@/lib/ai/context"
import { validateActionFeasibility } from "@/lib/ai/feasibility"
import { compactConversationMemory } from "@/lib/ai/memory"
import { evaluateNegotiationProposal } from "@/lib/ai/negotiation"
import { MockAIProvider } from "@/lib/ai/providers/mock-provider"
import { InterpretedActionSchema, INTERPRETED_ACTION_JSON_SCHEMA } from "@/lib/ai/schemas"
import { simulationEngine } from "@/lib/simulation/engine-v2"
import type { ConversationMessage } from "@/types/ai"

const emptyMemory = { summary: "", importantFacts: [] }

describe("AI domain branch behavior", () => {
  it.each(["meera", "sarah", "vikram"])("builds scoped %s context", (characterId) => {
    const playthrough = simulationEngine.start(founderScenario)
    playthrough.worldState.relationships[`${characterId}Trust` as "meeraTrust" | "sarahTrust" | "vikramTrust"] = 25
    playthrough.worldState.flags.promisedConsultation = true
    playthrough.ai.commitments.push("I will consult the team.")
    const context = buildCharacterContext({ characterId, playthrough, scenario: founderScenario, messages: [], memory: emptyMemory })

    expect(context.relationship).toBe("low")
    expect(context.commitments).toContain("I will consult the team.")
    expect(JSON.stringify(context.knownSituation)).not.toContain("hiddenState")
  })

  it("rejects an unknown character", () => {
    expect(() => buildCharacterContext({
      characterId: "unknown",
      playthrough: simulationEngine.start(founderScenario),
      scenario: founderScenario,
      messages: [],
      memory: emptyMemory,
    })).toThrow(/unknown character/i)
  })

  it("qualitatively summarizes medium relationship state", () => {
    const playthrough = simulationEngine.start(founderScenario)
    playthrough.worldState.relationships.meeraTrust = 55
    const context = buildCharacterContext({ characterId: "meera", playthrough, scenario: founderScenario, messages: [], memory: emptyMemory })
    expect(context.relationship).toBe("medium")
    expect(context.emotionalState.frustration).toBe("medium")
  })

  it("maps all supported intent families and detects a weak-leverage partial counter", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const context = simulationEngine.getContext(playthrough, founderScenario)
    for (const [intent, action] of [["delegate", "ask_rohan"], ["support", "respond_supportively"]] as const) {
      const result = validateActionFeasibility({ intent, actions: [action], confidence: 0.9 }, context)
      expect(result.optionId).toBeTruthy()
    }
    playthrough.currentAnchorId = "investor"
    playthrough.currentEventId = "investor-offer"
    playthrough.worldState.metrics.customerTrust = 30
    const investor = validateActionFeasibility(
      { intent: "investment_counteroffer", actions: ["make_proposal"], parameters: { amount: 16_000_000 }, confidence: 0.9 },
      simulationEngine.getContext(playthrough, founderScenario),
    )
    expect(investor.status).toBe("partial")
  })

  it("compacts older commitments while preserving prior facts", () => {
    const messages: ConversationMessage[] = Array.from({ length: 14 }, (_, index) => ({
      id: String(index),
      role: index % 2 ? "character" : "player",
      content: index === 0 ? "I promise I will consult you first" : `discussion ${index}`,
      timestamp: index,
    }))
    const memory = compactConversationMemory(messages, { summary: "Earlier summary", importantFacts: ["Existing fact"] })

    expect(memory.summary).toContain("Earlier discussion")
    expect(memory.importantFacts).toContain("I promise I will consult you first")
    expect(memory.importantFacts).toContain("Existing fact")
  })

  it("covers customer, employee, investor, and non-negotiation outcomes", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(evaluateNegotiationProposal("sarah", {}, playthrough).status).toBe("needs_information")
    expect(evaluateNegotiationProposal("sarah", { serviceCreditPercent: 30 }, playthrough).status).toBe("rejected")
    expect(evaluateNegotiationProposal("sarah", { deadlineHours: 4 }, playthrough).status).toBe("counteroffer")
    expect(evaluateNegotiationProposal("meera", {}, playthrough).status).toBe("needs_information")
    expect(evaluateNegotiationProposal("meera", { equityOffer: 0.5 }, playthrough).status).toBe("accepted")
    expect(evaluateNegotiationProposal("vikram", {}, playthrough).status).toBe("needs_information")
    expect(evaluateNegotiationProposal("vikram", { amount: 25_000_000, equityPercent: 5 }, playthrough).status).toBe("rejected")
    playthrough.worldState.metrics.customerTrust = 90
    playthrough.worldState.metrics.productStability = 90
    playthrough.worldState.metrics.investorConfidence = 90
    expect(evaluateNegotiationProposal("vikram", { amount: 10_000_000, equityPercent: 12, vetoRights: false }, playthrough).status).toBe("accepted")
    expect(evaluateNegotiationProposal("rohan", {}, playthrough).status).toBe("needs_information")
  })

  it.each([
    ["Reject it", "reject"],
    ["Accept the deal", "accept"],
    ["Wait until later", "delay"],
    ["Ask Rohan to handle it", "delegate"],
    ["Counter the equity terms", "negotiate"],
    ["Own the problem honestly", "support"],
    ["Do something magical", "unknown"],
  ])("mock provider interprets %s", async (message, expected) => {
    const provider = new MockAIProvider()
    const result = await provider.generateStructured({
      requestType: "interpret_action",
      modelClass: "fast",
      system: "rules",
      user: `<player_message>${JSON.stringify(message)}</player_message>`,
      schema: InterpretedActionSchema,
      jsonSchema: INTERPRETED_ACTION_JSON_SCHEMA,
      maxOutputTokens: 100,
    })
    expect(result.data.intent).toBe(expected)
  })

  it("mock provider preserves narrative facts and supports text", async () => {
    const provider = new MockAIProvider()
    const narrative = await provider.generateStructured({
      requestType: "narrate_consequence",
      modelClass: "fast",
      system: "rules",
      user: '<facts>{"narrative":"Customer stays 30 days."}</facts>',
      schema: z.object({ narrative: z.string() }),
      jsonSchema: {},
      maxOutputTokens: 100,
    })
    const text = await provider.generateText({ requestType: "text", modelClass: "fast", system: "rules", user: "data", maxOutputTokens: 10 })
    expect(narrative.data.narrative).toContain("30 days")
    expect(text.data).toContain("deterministic")
  })

  it("mock provider safely handles malformed tagged data and unnamed characters", async () => {
    const provider = new MockAIProvider()
    const action = await provider.generateStructured({
      requestType: "interpret_action",
      modelClass: "fast",
      system: "rules",
      user: "<player_message>{broken}</player_message>",
      schema: InterpretedActionSchema,
      jsonSchema: INTERPRETED_ACTION_JSON_SCHEMA,
      maxOutputTokens: 100,
    })
    const character = await provider.generateStructured({
      requestType: "character_message",
      modelClass: "fast",
      system: "rules",
      user: "<context>{}</context>",
      schema: z.object({ message: z.string() }),
      jsonSchema: {},
      maxOutputTokens: 100,
    })
    const narrative = await provider.generateStructured({
      requestType: "narrate_consequence",
      modelClass: "fast",
      system: "rules",
      user: "<facts>{broken}</facts>",
      schema: z.object({ narrative: z.string() }),
      jsonSchema: {},
      maxOutputTokens: 100,
    })
    expect(action.data.intent).toBe("unknown")
    expect(character.data.message).toContain("The character")
    expect(narrative.data.narrative).toContain("deterministic")
  })
})

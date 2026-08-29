import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { simulationEngine } from "@/lib/simulation/engine-v2"
import { deriveDecisionStyle, getCriticalTurningPoints } from "@/lib/simulation/actions"
import { resolveEnding } from "@/lib/simulation/endings"
import { getAvailableOptions, resolveAnchorVariant } from "@/lib/simulation/events"
import { MockActionInterpreter } from "@/lib/simulation/interpreters/mock-action-interpreter"

describe("LifeShift Phase 2 engine", () => {
  it("changes available customer actions after information is investigated", () => {
    const fresh = simulationEngine.start(founderScenario)
    const initialEvent = founderScenario.events[fresh.currentEventId]

    expect(getAvailableOptions(initialEvent.decision!, fresh.worldState).map((option) => option.id)).not.toContain(
      "present-remediation-plan",
    )

    const investigated = simulationEngine.processAction({
      playthrough: fresh,
      scenario: founderScenario,
      action: { eventId: fresh.currentEventId, optionId: "investigate-incident" },
    })
    const followUp = founderScenario.events[investigated.playthrough.currentEventId]

    expect(investigated.updatedState.unlockedInformation).toContain("engineering-incident-report")
    expect(getAvailableOptions(followUp.decision!, investigated.updatedState).map((option) => option.id)).toContain(
      "present-remediation-plan",
    )
  })

  it("records before/after decision evidence and keeps hidden effects out of visible deltas", () => {
    const playthrough = simulationEngine.start(founderScenario)
    const result = simulationEngine.processAction({
      playthrough,
      scenario: founderScenario,
      action: { eventId: playthrough.currentEventId, optionId: "handle-personally" },
    })

    expect(result.playthrough.decisions).toHaveLength(1)
    expect(result.playthrough.decisions[0].stateBefore.metrics.customerTrust).toBe(58)
    expect(result.playthrough.decisions[0].stateAfter.metrics.customerTrust).toBe(73)
    expect(result.visibleChanges.some((effect) => "path" in effect && effect.path === "hiddenState.founderBurnout")).toBe(false)
    expect(result.updatedState.hiddenState.founderBurnout).toBeGreaterThan(playthrough.worldState.hiddenState.founderBurnout)
    expect(result.updatedState.time).toBe(playthrough.worldState.time + 30)
    expect(result.playthrough.decisions[0].effectsApplied).toContainEqual({ type: "increment", path: "time", value: 30 })
  })

  it("triggers delayed consequences on the correct turn and attributes their source", () => {
    const fresh = simulationEngine.start(founderScenario)
    const delegated = simulationEngine.processAction({
      playthrough: fresh,
      scenario: founderScenario,
      action: { eventId: fresh.currentEventId, optionId: "delegate-rohan" },
    })

    expect(delegated.playthrough.worldState.pendingConsequences).toHaveLength(1)
    expect(delegated.triggeredConsequences).toHaveLength(0)

    const afterTeam = simulationEngine.processAction({
      playthrough: delegated.playthrough,
      scenario: founderScenario,
      action: { eventId: delegated.playthrough.currentEventId, optionId: "delay-compensation" },
    })
    expect(afterTeam.triggeredConsequences).toHaveLength(0)

    const afterInvestor = simulationEngine.processAction({
      playthrough: afterTeam.playthrough,
      scenario: founderScenario,
      action: { eventId: afterTeam.playthrough.currentEventId, optionId: "accept-investment" },
    })

    expect(afterInvestor.triggeredConsequences.map((item) => item.sourceDecisionId)).toContain("customer-crisis")
    expect(afterInvestor.playthrough.resolvedConsequences.map((item) => item.id)).toContain("delegated-debt-outage")
    expect(afterInvestor.updatedState.metrics.productStability).toBeLessThan(afterTeam.updatedState.metrics.productStability)
    expect(afterInvestor.updatedState.notifications["event-production-demo-outage"]).toMatchObject({
      title: "Production fails during a customer demo",
      read: false,
    })
  })

  it("makes investor negotiation depend on leverage earned earlier", () => {
    const strong = simulationEngine.start(founderScenario)
    strong.currentAnchorId = "investor"
    strong.currentEventId = "investor-offer"
    strong.worldState.metrics.customerTrust = 82
    strong.worldState.metrics.productStability = 78
    strong.worldState.company.monthlyRevenue = 260_000

    const weak = structuredClone(strong)
    weak.worldState.metrics.customerTrust = 31
    weak.worldState.metrics.productStability = 34
    weak.worldState.company.monthlyRevenue = 75_000

    const strongResult = simulationEngine.processAction({
      playthrough: strong,
      scenario: founderScenario,
      action: { eventId: "investor-offer", optionId: "negotiate-investment" },
    })
    const weakResult = simulationEngine.processAction({
      playthrough: weak,
      scenario: founderScenario,
      action: { eventId: "investor-offer", optionId: "negotiate-investment" },
    })

    expect(strongResult.updatedState.company.cash).toBeGreaterThan(weakResult.updatedState.company.cash)
    expect(strongResult.immediateConsequences[0].title).not.toBe(weakResult.immediateConsequences[0].title)
  })

  it("selects different co-founder and final-crisis anchor variants from world state", () => {
    const conflictAnchor = founderScenario.anchors.find((anchor) => anchor.id === "conflict")!
    const finalAnchor = founderScenario.anchors.find((anchor) => anchor.id === "final")!
    const healthy = structuredClone(founderScenario.initialState)
    healthy.relationships.rohanTrust = 84
    healthy.metrics.customerTrust = 82
    healthy.metrics.teamMorale = 78

    const founderCrisis = structuredClone(founderScenario.initialState)
    founderCrisis.relationships.rohanTrust = 18
    founderCrisis.metrics.founderStress = 94

    expect(resolveAnchorVariant(conflictAnchor, healthy).id).toBe("constructive")
    expect(resolveAnchorVariant(conflictAnchor, founderCrisis).id).toBe("departure-threat")
    expect(resolveAnchorVariant(finalAnchor, healthy).id).toBe("growth-opportunity")
    expect(resolveAnchorVariant(finalAnchor, founderCrisis).id).toBe("founder-crisis")
  })

  it("resolves trade-off endings by priority rather than best/worst scoring", () => {
    const funded = structuredClone(founderScenario.initialState)
    funded.flags.investorAccepted = true
    funded.company.cash = 15_000_000
    funded.company.founderEquity = 62

    const split = structuredClone(funded)
    split.relationships.rohanTrust = 12

    expect(resolveEnding(funded, founderScenario.endings).id).toBe("funded-controlled")
    expect(resolveEnding(split, founderScenario.endings).id).toBe("cofounder-split")
  })

  it("uses a replaceable local interpreter and is honest about unknown language", async () => {
    const interpreter = new MockActionInterpreter()
    const context = simulationEngine.getContext(simulationEngine.start(founderScenario), founderScenario)

    await expect(interpreter.interpret({ freeText: "Negotiate narrower veto rights" }, context)).resolves.toMatchObject({
      intent: "negotiate",
      understood: true,
    })
    await expect(interpreter.interpret({ freeText: "Summon a dragon" }, context)).resolves.toMatchObject({
      intent: "unknown",
      understood: false,
    })
  })

  it("restarting creates a clean versioned playthrough", () => {
    const first = simulationEngine.start(founderScenario)
    const changed = simulationEngine.processAction({
      playthrough: first,
      scenario: founderScenario,
      action: { eventId: first.currentEventId, optionId: "offer-discount" },
    }).playthrough
    const restarted = simulationEngine.restart(changed, founderScenario)

    expect(restarted.id).not.toBe(changed.id)
    expect(restarted.version).toBe(2)
    expect(restarted.turn).toBe(0)
    expect(restarted.decisions).toHaveLength(0)
    expect(restarted.worldState).toEqual(founderScenario.initialState)
  })

  it("derives a non-scientific decision style and critical turning points from recorded tags and effects", () => {
    let playthrough = simulationEngine.start(founderScenario)
    for (const optionId of ["handle-personally", "equity-offer", "reject-investment"]) {
      playthrough = simulationEngine.processAction({
        playthrough,
        scenario: founderScenario,
        action: { eventId: playthrough.currentEventId, optionId },
      }).playthrough
    }

    const style = deriveDecisionStyle(playthrough.decisions)
    expect(style.peopleFirst).toBeGreaterThan(50)
    expect(style.independence).toBeGreaterThan(50)
    expect(Object.values(style).every((value) => value >= 5 && value <= 95)).toBe(true)
    expect(getCriticalTurningPoints(playthrough.decisions, 2)).toHaveLength(2)
  })
})

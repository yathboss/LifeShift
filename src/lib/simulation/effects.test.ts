import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { applyStateEffects, normalizeWorldState } from "@/lib/simulation/effects"
import {
  getCompanyHealth,
  getCustomerPresentation,
  getFinancePresentation,
  getMonthlyBurn,
  getRelationshipPresentation,
  getRelationshipStatus,
  getRunway,
  getTeamPresentation,
  getTeamStability,
} from "@/lib/simulation/selectors"

describe("structured world-state effects", () => {
  it("increments and sets nested values without mutating the previous world", () => {
    const initial = founderScenario.initialState
    const next = applyStateEffects(initial, [
      { type: "increment", path: "metrics.customerTrust", value: 15 },
      { type: "increment", path: "company.cash", value: -95_000 },
      { type: "set", path: "time", value: 690 },
    ])

    expect(next.metrics.customerTrust).toBe(73)
    expect(next.company.cash).toBe(745_000)
    expect(next.time).toBe(690)
    expect(initial.company.cash).toBe(840_000)
  })

  it("supports information unlocks and typed flags", () => {
    const next = applyStateEffects(founderScenario.initialState, [
      { type: "unlock", target: "engineering-incident-report" },
      { type: "flag", key: "readIncidentReport", value: true },
    ])

    expect(next.unlockedInformation).toContain("engineering-incident-report")
    expect(next.flags.readIncidentReport).toBe(true)
  })

  it("clamps bounded metrics and prevents invalid financial state", () => {
    const next = applyStateEffects(founderScenario.initialState, [
      { type: "increment", path: "metrics.founderStress", value: 500 },
      { type: "increment", path: "relationships.rohanTrust", value: -500 },
      { type: "set", path: "company.cash", value: Number.NaN },
      { type: "set", path: "company.customers", value: -4 },
      { type: "set", path: "company.founderEquity", value: 180 },
    ])

    expect(next.metrics.founderStress).toBe(100)
    expect(next.relationships.rohanTrust).toBe(0)
    expect(next.company.cash).toBe(0)
    expect(next.company.customers).toBe(0)
    expect(next.company.founderEquity).toBe(100)
  })

  it("normalizes malformed numeric values safely", () => {
    const malformed = structuredClone(founderScenario.initialState)
    malformed.company.monthlyRevenue = Number.POSITIVE_INFINITY
    malformed.metrics.teamMorale = -20
    malformed.time = Number.NaN

    const normalized = normalizeWorldState(malformed)
    expect(normalized.company.monthlyRevenue).toBe(0)
    expect(normalized.metrics.teamMorale).toBe(0)
    expect(normalized.time).toBe(0)
  })

  it("rolls simulation time into the next day", () => {
    const next = applyStateEffects(founderScenario.initialState, [
      { type: "increment", path: "time", value: 900 },
    ])

    expect(next.day).toBe(144)
    expect(next.time).toBe(42)
  })

  it("derives burn, runway, health, team stability, and relationship labels", () => {
    const state = founderScenario.initialState

    expect(getMonthlyBurn(state)).toBe(state.company.monthlyExpenses - state.company.monthlyRevenue)
    expect(getRunway(state)).toBeCloseTo(state.company.cash / getMonthlyBurn(state), 4)
    expect(["fragile", "surviving", "stable", "strong"]).toContain(getCompanyHealth(state))
    expect(getTeamStability(state)).toBeGreaterThanOrEqual(0)
    expect(getTeamStability(state)).toBeLessThanOrEqual(100)
    expect(getRelationshipStatus(82)).toBe("Strong")
    expect(getRelationshipStatus(27)).toBe("Strained")
  })

  it("maps hidden simulation state to qualitative environment presentations", () => {
    const state = founderScenario.initialState

    expect(getFinancePresentation(state)).toMatchObject({
      cash: 840_000,
      monthlyRevenue: 120_000,
      monthlyExpenses: 280_000,
      netBurn: 160_000,
      runwayMonths: 5.25,
    })
    expect(getCustomerPresentation(state)).toMatchObject({ accountName: "NovaRetail", health: "At Risk" })
    expect(getTeamPresentation(state).morale).toBe("Steady")
    expect(getRelationshipPresentation(state, "rohan")).toBe("Strong")
  })

  it("covers critical, healthy, and stable qualitative thresholds", () => {
    const state = structuredClone(founderScenario.initialState)
    state.company.cash = 100_000
    expect(getFinancePresentation(state).runwayStatus).toBe("Critical")
    state.company.monthlyRevenue = 400_000
    expect(getFinancePresentation(state).runwayStatus).toBe("Healthy")

    state.hiddenState.novaRetailChurnRisk = 100
    state.metrics.customerTrust = 0
    expect(getCustomerPresentation(state).health).toBe("Critical")
    state.hiddenState.novaRetailChurnRisk = 0
    state.metrics.customerTrust = 100
    expect(getCustomerPresentation(state).health).toBe("Stable")

    state.metrics.teamMorale = 90
    state.hiddenState.meeraFlightRisk = 20
    expect(getTeamPresentation(state)).toMatchObject({ morale: "Strong", workload: "High" })
    state.metrics.teamMorale = 20
    state.hiddenState.meeraFlightRisk = 90
    expect(getTeamPresentation(state)).toMatchObject({ morale: "Concerned", workload: "Critical" })
    expect(getRelationshipStatus(65)).toBe("Healthy")
    expect(getRelationshipStatus(45)).toBe("Tense")
    expect(getRelationshipStatus(5)).toBe("Critical")
  })
})

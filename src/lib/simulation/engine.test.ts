import { describe, expect, it } from "vitest"
import {
  applyDecision,
  deriveDecisionProfile,
  deriveEnding,
  formatCurrency,
  interpretFreeText,
} from "@/lib/simulation/engine"
import type { WorldState } from "@/types/lifeshift"

const initialState: WorldState = {
  cash: 840000,
  runway: 5.2,
  revenue: 120000,
  teamSize: 5,
  customers: 14,
  customerTrust: 58,
  teamMorale: 72,
  stress: 43,
  investorConfidence: 64,
  founderEquity: 80,
  cofounderTrust: 82,
}

describe("simulation engine", () => {
  it("applies numeric state changes without mutating the previous state", () => {
    const next = applyDecision(initialState, { customerTrust: 13, stress: 8, cash: -40000 })

    expect(next).toMatchObject({ customerTrust: 71, stress: 51, cash: 800000 })
    expect(initialState.customerTrust).toBe(58)
  })

  it("clamps percentage-style metrics to realistic bounds", () => {
    const next = applyDecision(initialState, { customerTrust: 80, teamMorale: -100 })

    expect(next.customerTrust).toBe(100)
    expect(next.teamMorale).toBe(0)
  })

  it("interprets a free-form negotiation as a structured intent", () => {
    expect(interpretFreeText("Call Sarah, own the outage and offer one month of support")).toMatchObject({
      actionType: "negotiate",
      target: "customer",
    })
  })

  it("selects a strong ending for a solvent company with healthy relationships", () => {
    expect(deriveEnding({ ...initialState, runway: 14, customerTrust: 78, teamMorale: 80 })).toBe("strong")
  })

  it("selects a collapse ending when cash or team viability is exhausted", () => {
    expect(deriveEnding({ ...initialState, cash: 0, runway: 0.1, teamMorale: 18 })).toBe("collapse")
  })

  it("selects high-growth and survival endings for their distinct tradeoffs", () => {
    expect(deriveEnding({ ...initialState, runway: 14, founderEquity: 62 })).toBe("high-growth")
    expect(deriveEnding({ ...initialState, runway: 4, customerTrust: 45 })).toBe("survival")
  })

  it.each([
    ["Ask Rohan to handle this", "delegate", "cofounder"],
    ["Accept Vikram's investment", "accept", "investor"],
    ["Reject the board terms", "reject", "investor"],
    ["Inspect the team salary data", "investigate", "team"],
    ["Give Meera clarity and support", "support", "team"],
    ["Wait and think", "support", "situation"],
  ] as const)("interprets %s", (text, actionType, target) => {
    expect(interpretFreeText(text)).toMatchObject({ actionType, target })
  })

  it("derives a bounded, non-scientific decision profile from the completed path", () => {
    const profile = deriveDecisionProfile(
      [
        { chapterId: "offer", chapterTitle: "The Offer", optionId: "n", label: "Negotiate alternative terms", outcome: { eyebrow: "", title: "", narrative: "", stateChanges: {}, notes: [] } },
        { chapterId: "team", chapterTitle: "The Team", optionId: "s", label: "Support the team", outcome: { eyebrow: "", title: "", narrative: "", stateChanges: {}, notes: [] } },
        { chapterId: "choice", chapterTitle: "The Choice", optionId: "r", label: "Reject outside control", outcome: { eyebrow: "", title: "", narrative: "", stateChanges: {}, notes: [] } },
      ],
      { ...initialState, runway: 14, founderEquity: 72 },
    )

    expect(profile.riskTolerance).toBeGreaterThan(58)
    expect(profile.peopleFirst).toBeLessThanOrEqual(96)
    expect(profile.independence).toBeGreaterThanOrEqual(72)
    expect(Object.values(profile).every((value) => value <= 96)).toBe(true)
  })

  it("formats currency using Indian grouping", () => {
    expect(formatCurrency(840000)).toContain("8,40,000")
  })

  it("never lets financial or count metrics become negative", () => {
    const next = applyDecision(initialState, { cash: -900000, runway: -10, customers: -30 })
    expect(next).toMatchObject({ cash: 0, runway: 0, customers: 0 })
  })
})

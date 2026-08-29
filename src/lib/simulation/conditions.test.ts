import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { evaluateCondition, evaluateConditions } from "@/lib/simulation/conditions"

describe("scenario conditions", () => {
  const state = founderScenario.initialState

  it.each([
    [{ path: "metrics.customerTrust", operator: "gt", value: 50 }, true],
    [{ path: "metrics.customerTrust", operator: "gte", value: 58 }, true],
    [{ path: "metrics.customerTrust", operator: "lt", value: 40 }, false],
    [{ path: "company.customers", operator: "eq", value: 14 }, true],
    [{ path: "flags.investorAccepted", operator: "neq", value: true }, true],
    [{ path: "company.cash", operator: "exists" }, true],
  ] as const)("evaluates %o", (condition, expected) => {
    expect(evaluateCondition(state, condition)).toBe(expected)
  })

  it("supports nested all and any groups", () => {
    expect(
      evaluateConditions(state, {
        all: [
          { path: "metrics.customerTrust", operator: "gte", value: 50 },
          {
            any: [
              { path: "relationships.rohanTrust", operator: "gt", value: 80 },
              { path: "company.cash", operator: "gt", value: 2_000_000 },
            ],
          },
        ],
      }),
    ).toBe(true)
  })

  it("fails safely for unknown paths and incompatible comparisons", () => {
    expect(evaluateCondition(state, { path: "company.unknown", operator: "exists" })).toBe(false)
    expect(evaluateCondition(state, { path: "company", operator: "gt", value: 12 })).toBe(false)
    expect(evaluateCondition(state, { path: "time", operator: "gt", value: 12 })).toBe(true)
  })
})

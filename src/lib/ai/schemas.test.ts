import { describe, expect, it } from "vitest"
import {
  CharacterResponseSchema,
  InterpretedActionSchema,
  NarrativeResponseSchema,
} from "@/lib/ai/schemas"

describe("AI structured output schemas", () => {
  it("accepts a bounded interpreted action without world-state effects", () => {
    const parsed = InterpretedActionSchema.parse({
      intent: "customer_negotiation",
      target: "sarah",
      actions: ["accept_responsibility", "promise_remediation"],
      parameters: { deadlineHours: 48 },
      tone: "honest",
      reasoningSummary: "A direct, accountable response.",
      confidence: 0.94,
    })

    expect(parsed.parameters).toEqual({ deadlineHours: 48 })
  })

  it("rejects extra fields that attempt to mutate state", () => {
    const result = InterpretedActionSchema.safeParse({
      intent: "accept",
      actions: ["accept_offer"],
      confidence: 1,
      stateEffects: [{ path: "company.cash", value: 999_999_999 }],
    })

    expect(result.success).toBe(false)
  })

  it("validates grounded character and narrative outputs", () => {
    expect(CharacterResponseSchema.parse({ message: "I need the incident timeline first." }).message).toContain("timeline")
    expect(
      NarrativeResponseSchema.parse({ narrative: "NovaRetail stays for 30 days while the report is prepared." }).narrative,
    ).toContain("30 days")
  })
})

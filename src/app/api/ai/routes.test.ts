import { beforeEach, describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { simulationEngine } from "@/lib/simulation/engine-v2"
import { POST as characterMessage } from "@/app/api/ai/character-message/route"
import { POST as interpretAction } from "@/app/api/ai/interpret-action/route"

describe("AI route handlers", () => {
  beforeEach(() => {
    process.env.AI_ENABLED = "false"
  })

  it("validates and interprets actions in mock mode without a key", async () => {
    const response = await interpretAction(
      new Request("http://localhost/api/ai/interpret-action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          input: "Tell Rohan to explain exactly what broke",
          playthrough: simulationEngine.start(founderScenario),
        }),
      }),
    )
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(response.headers.get("x-request-id")).toMatch(/^[a-f0-9-]{36}$/i)
    expect(body.feasibility.optionId).toBe("investigate-incident")
    expect(body.mode).toBe("mock")
  })

  it("returns a stable validation error envelope", async () => {
    const response = await interpretAction(
      new Request("http://localhost/api/ai/interpret-action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: "" }),
      }),
    )
    const body = await response.json()

    expect(response.status).toBe(422)
    expect(body.error.code).toBe("VALIDATION_ERROR")
  })

  it("returns grounded character dialogue in mock mode", async () => {
    const response = await characterMessage(
      new Request("http://localhost/api/ai/character-message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          characterId: "rohan",
          message: "What broke last night?",
          playthrough: simulationEngine.start(founderScenario),
          messages: [],
          memory: { summary: "", importantFacts: [] },
        }),
      }),
    )
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.message).toMatch(/concrete|reliability|incident/i)
  })
})

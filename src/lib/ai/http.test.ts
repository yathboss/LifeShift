import { describe, expect, it } from "vitest"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { readJson, validatedScenario } from "@/lib/ai/http"
import { simulationEngine } from "@/lib/simulation/engine-v2"

describe("validatedScenario", () => {
  it("uses the server-owned scenario when the client omits one", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(validatedScenario(undefined, founderScenario, playthrough)).toBe(founderScenario)
  })

  it("accepts a structurally valid scenario bound to the active playthrough", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(validatedScenario(structuredClone(founderScenario), founderScenario, playthrough).id).toBe(founderScenario.id)
  })

  it("rejects malformed, mismatched, and oversized client scenarios", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(() => validatedScenario(null, founderScenario, playthrough)).toThrow(/invalid scenario/i)
    expect(() => validatedScenario({ ...founderScenario, id: "other" }, founderScenario, playthrough)).toThrow(/invalid scenario/i)
    expect(() => validatedScenario({ ...founderScenario, anchors: Array(13).fill(founderScenario.anchors[0]) }, founderScenario, playthrough)).toThrow(/invalid scenario/i)
  })
})

describe("readJson", () => {
  it("rejects request bodies over the configured byte limit", async () => {
    const request = new Request("http://localhost/api/ai/interpret-action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ input: "a".repeat(100) }),
    })

    await expect(readJson(request, { maxBytes: 32 })).rejects.toMatchObject({
      code: "PAYLOAD_TOO_LARGE",
      statusCode: 413,
    })
  })
})

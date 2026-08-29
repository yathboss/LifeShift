import { describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { OpenAIProvider } from "@/lib/ai/providers/openai-provider"

const request = {
  requestType: "provider_error_test",
  modelClass: "fast" as const,
  system: "rules",
  user: "data",
  schema: z.object({ answer: z.string() }).strict(),
  jsonSchema: { type: "object", properties: { answer: { type: "string" } }, required: ["answer"], additionalProperties: false },
  maxOutputTokens: 50,
}

function provider(fetcher: typeof fetch) {
  return new OpenAIProvider({ apiKey: "secret", fastModel: "fast", reasoningModel: "strong", timeoutMs: 100 }, fetcher)
}

describe("OpenAI provider failures", () => {
  it("rejects malformed and empty structured output", async () => {
    const malformed = provider(vi.fn(async () => new Response(JSON.stringify({ output_text: "not-json" }), { status: 200 })) as typeof fetch)
    const empty = provider(vi.fn(async () => new Response(JSON.stringify({ output: [] }), { status: 200 })) as typeof fetch)
    await expect(malformed.generateStructured(request)).rejects.toMatchObject({ code: "AI_INVALID_RESPONSE" })
    await expect(empty.generateStructured(request)).rejects.toMatchObject({ code: "AI_INVALID_RESPONSE" })
  })

  it("surfaces rate limits and network failures as typed errors", async () => {
    const limited = provider(vi.fn(async () => new Response("limited", { status: 429 })) as typeof fetch)
    const offline = provider(vi.fn(async () => { throw new TypeError("offline") }) as typeof fetch)
    await expect(limited.generateStructured(request)).rejects.toMatchObject({ code: "AI_RATE_LIMITED", retriable: true })
    await expect(offline.generateStructured(request)).rejects.toMatchObject({ code: "AI_UNAVAILABLE", retriable: true })
  })

  it("uses the reasoning model for plain text and direct output_text", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ output_text: "Grounded response" }), { status: 200 }))
    const result = await provider(fetcher as typeof fetch).generateText({
      requestType: "text",
      modelClass: "reasoning",
      system: "rules",
      user: "data",
      maxOutputTokens: 50,
    })
    expect(result.data).toBe("Grounded response")
    expect(result.metrics.model).toBe("strong")
  })
})

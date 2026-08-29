import { describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { OpenAIProvider } from "@/lib/ai/providers/openai-provider"

describe("OpenAI provider boundary", () => {
  it("uses server configuration and parses structured response text", async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          output: [{ type: "message", content: [{ type: "output_text", text: '{"answer":"safe"}' }] }],
          usage: { input_tokens: 12, output_tokens: 4, total_tokens: 16 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    )
    const provider = new OpenAIProvider({ apiKey: "server-only", fastModel: "test-fast", reasoningModel: "test-strong" }, fetcher)
    const result = await provider.generateStructured({
      requestType: "test",
      modelClass: "fast",
      system: "Return structured data.",
      user: "Untrusted player data",
      schema: z.object({ answer: z.string() }).strict(),
      jsonSchema: {
        type: "object",
        properties: { answer: { type: "string" } },
        required: ["answer"],
        additionalProperties: false,
      },
      maxOutputTokens: 100,
    })

    expect(result.data).toEqual({ answer: "safe" })
    expect(result.metrics.tokens?.total).toBe(16)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(fetcher.mock.calls[0])).not.toContain("NEXT_PUBLIC")
  })
})

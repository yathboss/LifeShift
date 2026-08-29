import { afterEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { getAIProvider, isAIEnabled } from "@/lib/ai/config"
import { AIConfigurationError, AIError, AIValidationError } from "@/lib/ai/errors"
import { aiErrorResponse, readJson, validatedPlaythrough } from "@/lib/ai/http"
import { getRecentAIMetrics, recordAIMetric } from "@/lib/ai/metrics"

describe("AI infrastructure boundaries", () => {
  afterEach(() => {
    delete process.env.AI_ENABLED
    delete process.env.AI_API_KEY
    delete process.env.AI_MODEL_FAST
    delete process.env.AI_MODEL_REASONING
    vi.restoreAllMocks()
  })

  it("selects mock mode unless every server-only setting is present", () => {
    expect(isAIEnabled()).toBe(false)
    expect(getAIProvider().name).toBe("mock")
    process.env.AI_ENABLED = "true"
    process.env.AI_API_KEY = "secret"
    process.env.AI_MODEL_FAST = "fast"
    process.env.AI_MODEL_REASONING = "strong"
    expect(isAIEnabled()).toBe(true)
    expect(getAIProvider().name).toBe("openai")
  })

  it("returns typed HTTP envelopes without leaking internals", async () => {
    const validation = aiErrorResponse(new z.ZodError([{ code: "custom", path: ["input"], message: "Required", input: undefined }]))
    const known = aiErrorResponse(new AIError("Try again", "KNOWN", 409))
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    const unknown = aiErrorResponse(new Error("secret internal detail"))
    expect(validation.status).toBe(422)
    expect(known.status).toBe(409)
    expect((await unknown.json()).error.message).not.toContain("secret")
    expect(() => validatedPlaythrough(null)).toThrow(/invalid playthrough/i)
  })

  it("handles malformed JSON and exposes typed error metadata", async () => {
    await expect(readJson(new Request("http://local", { method: "POST", body: "{" }))).rejects.toMatchObject({ code: "INVALID_JSON" })
    expect(new AIValidationError().retriable).toBe(true)
    expect(new AIConfigurationError().statusCode).toBe(503)
  })

  it("tracks bounded non-sensitive metrics", () => {
    for (let index = 0; index < 55; index += 1) recordAIMetric({ requestType: "test", model: "mock", latencyMs: index, success: true })
    const metrics = getRecentAIMetrics()
    expect(metrics).toHaveLength(50)
    expect(metrics.at(-1)?.latencyMs).toBe(54)
  })

  it("logs only metric metadata in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined)
    recordAIMetric({ requestType: "dialogue", model: "mock", latencyMs: 2, success: false, errorCode: "OFFLINE" })
    expect(log).toHaveBeenCalledWith("[LifeShift AI]", expect.objectContaining({ requestType: "dialogue", errorCode: "OFFLINE" }))
    vi.unstubAllEnvs()
  })
})

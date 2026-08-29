import { afterEach, describe, expect, it } from "vitest"
import { getAIModeStatus, getAIProvider } from "@/lib/ai/config"
import { recordProviderFailure, resetProviderHealthForTests } from "@/lib/ai/health"

const keys = ["NEXT_PUBLIC_DEMO_MODE", "AI_ENABLED", "AI_API_KEY", "AI_MODEL_FAST", "AI_MODEL_REASONING"] as const
const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]))

afterEach(() => {
  for (const key of keys) {
    const value = original[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  resetProviderHealthForTests()
})

function configureLive(): void {
  process.env.AI_ENABLED = "true"
  process.env.AI_API_KEY = "server-secret"
  process.env.AI_MODEL_FAST = "fast-model"
  process.env.AI_MODEL_REASONING = "reasoning-model"
}

describe("AI operating modes", () => {
  it("forces deterministic mock behavior in explicit demo mode", () => {
    configureLive()
    process.env.NEXT_PUBLIC_DEMO_MODE = "true"

    expect(getAIProvider().name).toBe("mock")
    expect(getAIModeStatus()).toMatchObject({ mode: "demo", provider: "mock", configured: true })
  })

  it("uses live mode only when all server-side provider settings exist", () => {
    configureLive()
    delete process.env.NEXT_PUBLIC_DEMO_MODE

    expect(getAIProvider().name).toBe("openai")
    expect(getAIModeStatus()).toMatchObject({ mode: "live", provider: "openai", configured: true, circuit: "closed" })
  })

  it("opens the provider circuit after repeated failures and falls back safely", () => {
    configureLive()
    recordProviderFailure(1_000)
    recordProviderFailure(1_001)
    recordProviderFailure(1_002)

    expect(getAIProvider(1_003).name).toBe("mock")
    expect(getAIModeStatus(1_003)).toMatchObject({ mode: "fallback", provider: "mock", circuit: "open" })
    expect(getAIProvider(32_000).name).toBe("openai")
  })
})

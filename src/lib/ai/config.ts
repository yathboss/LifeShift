import { MockAIProvider } from "@/lib/ai/providers/mock-provider"
import { OpenAIProvider } from "@/lib/ai/providers/openai-provider"
import { getProviderHealth, isProviderCircuitOpen, recordProviderFailure, recordProviderSuccess } from "@/lib/ai/health"
import type { AIProvider, StructuredAIRequest, TextAIRequest } from "@/types/ai"

class HealthTrackedProvider implements AIProvider {
  readonly name: string

  constructor(private readonly provider: AIProvider) {
    this.name = provider.name
  }

  async generateStructured<T>(request: StructuredAIRequest<T>) {
    try {
      const result = await this.provider.generateStructured(request)
      recordProviderSuccess()
      return result
    } catch (error) {
      recordProviderFailure()
      throw error
    }
  }

  async generateText(request: TextAIRequest) {
    try {
      const result = await this.provider.generateText(request)
      recordProviderSuccess()
      return result
    } catch (error) {
      recordProviderFailure()
      throw error
    }
  }
}

function hasLiveConfiguration(): boolean {
  return process.env.AI_ENABLED === "true"
    && Boolean(process.env.AI_API_KEY)
    && Boolean(process.env.AI_MODEL_FAST)
    && Boolean(process.env.AI_MODEL_REASONING)
}

export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true"
}

export function isAIEnabled(): boolean {
  return hasLiveConfiguration() && !isDemoMode()
}

export function getAIProvider(now = Date.now()): AIProvider {
  const apiKey = process.env.AI_API_KEY
  const fastModel = process.env.AI_MODEL_FAST
  const reasoningModel = process.env.AI_MODEL_REASONING
  if (!isAIEnabled() || !apiKey || !fastModel || !reasoningModel || isProviderCircuitOpen(now)) return new MockAIProvider()
  return new HealthTrackedProvider(new OpenAIProvider({
    apiKey,
    fastModel,
    reasoningModel,
    timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 12_000),
  }))
}

export function getAIModeStatus(now = Date.now()) {
  const configured = hasLiveConfiguration()
  const health = getProviderHealth(now)
  if (isDemoMode()) return { mode: "demo" as const, provider: "mock" as const, configured, ...health }
  if (!configured) return { mode: "mock" as const, provider: "mock" as const, configured, ...health }
  if (health.circuit === "open") return { mode: "fallback" as const, provider: "mock" as const, configured, ...health }
  return { mode: "live" as const, provider: "openai" as const, configured, ...health }
}

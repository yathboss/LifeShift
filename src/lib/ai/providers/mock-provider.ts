import { AIValidationError } from "@/lib/ai/errors"
import type { AIProvider, AIResult, StructuredAIRequest, TextAIRequest } from "@/types/ai"

function actionCandidate(user: string): Record<string, unknown> {
  const encoded = /<player_message>(.*?)<\/player_message>/s.exec(user)?.[1]
  let value = user
  if (encoded) {
    try { value = String(JSON.parse(encoded)) } catch { value = encoded }
  }
  value = value.toLowerCase()
  const mapping: Array<[RegExp, string, string]> = [
    [/root cause|investigat|what broke|inspect/, "investigate", "request_root_cause"],
    [/reject|decline|walk away/, "reject", "reject_offer"],
    [/accept|agree|take the deal/, "accept", "accept_offer"],
    [/delay|wait|postpone/, "delay", "delay_decision"],
    [/delegate|ask rohan|let rohan/, "delegate", "delegate_response"],
    [/counter|terms|offer|negot|credit|equity|salary/, "negotiate", "make_proposal"],
    [/support|listen|own|honest|reliability/, "support", "respond_supportively"],
  ]
  const matched = mapping.find(([pattern]) => pattern.test(value))
  if (!matched) return { intent: "unknown", actions: [], confidence: 0.25 }
  return { intent: matched[1], actions: [matched[2]], confidence: 0.86 }
}

export class MockAIProvider implements AIProvider {
  readonly name = "mock"

  async generateStructured<T>(request: StructuredAIRequest<T>): Promise<AIResult<T>> {
    let candidate: Record<string, unknown>
    if (request.requestType === "interpret_action") candidate = actionCandidate(request.user)
    else if (request.requestType === "character_message") {
      const name = /"name":"([^"]+)/.exec(request.user)?.[1]?.split(" ")[0] ?? "The character"
      candidate = {
        message: `${name}: I hear the direction. Make the commitment concrete, and I’ll respond to what is actually feasible.`,
      }
    } else {
      const encodedFacts = /<facts>(.*?)<\/facts>/s.exec(request.user)?.[1]
      let narrative = "The confirmed deterministic outcome stands."
      if (encodedFacts) {
        try {
          const facts = JSON.parse(encodedFacts) as { narrative?: unknown }
          if (typeof facts.narrative === "string") narrative = facts.narrative
        } catch { /* deterministic fallback stays intact */ }
      }
      candidate = { narrative }
    }
    const parsed = request.schema.safeParse(candidate)
    if (!parsed.success) throw new AIValidationError("Mock AI could not satisfy the requested schema")
    return { data: parsed.data, metrics: { requestType: request.requestType, model: "mock", latencyMs: 0, success: true } }
  }

  async generateText(request: TextAIRequest): Promise<AIResult<string>> {
    return { data: "The deterministic simulation outcome stands.", metrics: { requestType: request.requestType, model: "mock", latencyMs: 0, success: true } }
  }
}

import type {
  ActionInterpreter,
  InterpretedAction,
  MockIntent,
  PlayerActionInput,
  SimulationContext,
} from "@/types/simulation"

const patterns: Array<[Exclude<MockIntent, "unknown">, RegExp]> = [
  ["accept", /\b(accept|agree|take the deal|say yes)\b/i],
  ["reject", /\b(reject|decline|walk away|say no)\b/i],
  ["delay", /\b(delay|wait|later|postpone|defer)\b/i],
  ["investigate", /\b(investigate|inspect|read|check|diagnose|root cause)\b/i],
  ["delegate", /\b(delegate|ask rohan|let rohan|hand off)\b/i],
  ["negotiate", /\b(negotiate|counter|terms|veto|discount|call|offer)\b/i],
  ["support", /\b(support|listen|honest|raise|help|reliability)\b/i],
]

export class MockActionInterpreter implements ActionInterpreter {
  async interpret(input: PlayerActionInput, context: SimulationContext): Promise<InterpretedAction> {
    const freeText = input.freeText?.trim() ?? ""
    const intent = patterns.find(([, pattern]) => pattern.test(freeText))?.[0] ?? "unknown"
    const option = intent === "unknown" ? undefined : context.availableOptions.find((candidate) => candidate.intent === intent)

    if (!option) {
      return {
        intent: "unknown",
        understood: false,
        confidence: 0,
        feedback:
          "For this prototype, that action isn't available yet. Try describing whether you'd like to negotiate, accept, reject, investigate, delegate, support, or delay.",
      }
    }

    return { intent, understood: true, confidence: 0.86, optionId: option.id }
  }
}


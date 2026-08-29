import type {
  DecisionProfile,
  EndingId,
  InterpretedAction,
  PlayerDecision,
  WorldState,
} from "@/types/lifeshift"

const boundedMetrics: Array<keyof WorldState> = [
  "customerTrust",
  "teamMorale",
  "stress",
  "investorConfidence",
  "founderEquity",
  "cofounderTrust",
]

const nonNegativeMetrics: Array<keyof WorldState> = ["cash", "runway", "revenue", "teamSize", "customers"]

export function applyDecision(state: WorldState, changes: Partial<WorldState>): WorldState {
  const next = { ...state }

  for (const [metric, change] of Object.entries(changes) as Array<[keyof WorldState, number]>) {
    const value = state[metric] + change
    if (boundedMetrics.includes(metric)) next[metric] = Math.min(100, Math.max(0, value))
    else if (nonNegativeMetrics.includes(metric)) next[metric] = Math.max(0, value)
    else next[metric] = value
  }

  return next
}

export function interpretFreeText(input: string): InterpretedAction {
  const text = input.toLowerCase()
  const target = text.match(/sarah|customer|novaretail|outage/)
    ? "customer"
    : text.match(/meera|salary|employee|team/)
      ? "team"
      : text.match(/vikram|investor|equity|board/)
        ? "investor"
        : text.match(/rohan|co-founder|cofounder/)
          ? "cofounder"
          : "situation"

  const actionType = text.match(/accept|agree|take the deal/)
    ? "accept"
    : text.match(/reject|decline|walk away/)
      ? "reject"
      : text.match(/ask|delegate|handle/)
        ? "delegate"
        : text.match(/check|inspect|read|investigate/)
          ? "investigate"
          : text.match(/call|offer|negotiate|compensat|alternative/)
            ? "negotiate"
            : "support"

  return { actionType, target, confidence: target === "situation" ? 0.58 : 0.86 }
}

export function deriveEnding(state: WorldState): EndingId {
  if (state.cash <= 0 || state.runway < 0.5 || state.teamMorale < 25) return "collapse"
  if (state.runway >= 12 && state.founderEquity < 70) return "high-growth"
  if (state.runway >= 10 && state.customerTrust >= 65 && state.teamMorale >= 65 && state.cofounderTrust >= 55) {
    return "strong"
  }
  return "survival"
}

export function deriveDecisionProfile(decisions: PlayerDecision[], state: WorldState): DecisionProfile {
  const labels = decisions.map((decision) => `${decision.label} ${decision.customText ?? ""}`.toLowerCase()).join(" ")
  const negotiated = (labels.match(/negotiat|alternative|personally|listen/g) ?? []).length
  const accepted = (labels.match(/accept|investment|salary|support/g) ?? []).length
  const rejected = (labels.match(/reject|decline|independence|control/g) ?? []).length

  return {
    riskTolerance: Math.min(94, 58 + negotiated * 7 + rejected * 5),
    peopleFirst: Math.min(96, Math.round((state.teamMorale + state.cofounderTrust) / 2) + accepted * 3),
    financialCaution: Math.min(92, Math.max(32, Math.round(state.runway * 5 + 28))),
    independence: Math.min(96, Math.round(state.founderEquity) + rejected * 4),
    longTermThinking: Math.min(95, 55 + negotiated * 8),
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value)
}

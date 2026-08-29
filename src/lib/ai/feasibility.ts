import type { ActionFeasibility, StructuredInterpretedAction } from "@/types/ai"
import type { DecisionOption, SimulationContext } from "@/types/simulation"

function numericParameter(action: StructuredInterpretedAction, key: string): number | undefined {
  const value = action.parameters?.[key]
  return typeof value === "number" ? value : undefined
}

function candidateIntent(action: StructuredInterpretedAction): string | undefined {
  const combined = `${action.intent} ${action.actions.join(" ")}`.toLowerCase()
  if (/investigat|inspect|root.?cause|diagnos|request.*information/.test(combined)) return "investigate"
  if (/delegate|ask_rohan|hand.?off/.test(combined)) return "delegate"
  if (/delay|wait|postpone|defer/.test(combined)) return "delay"
  if (/reject|decline|walk.?away|cannot_afford/.test(combined)) return "reject"
  if (/accept|agree|take.*deal/.test(combined)) return "accept"
  if (/negot|counter|proposal|compensation|credit|terms|offer/.test(combined)) return "negotiate"
  if (/support|listen|honest|reliability|personally|remediation/.test(combined)) return "support"
  return undefined
}

function findOption(options: DecisionOption[], action: StructuredInterpretedAction): DecisionOption | undefined {
  const combined = `${action.intent} ${action.actions.join(" ")}`.toLowerCase()
  const exact = options.find((option) => combined.includes(option.id.replaceAll("-", "_")))
  if (exact) return exact
  const intent = candidateIntent(action)
  return options.find((option) => option.intent === intent)
}

export function validateActionFeasibility(
  action: StructuredInterpretedAction,
  context: SimulationContext,
): ActionFeasibility {
  if (action.confidence < 0.55 || action.actions.length === 0) {
    return {
      status: "invalid",
      reason: "The requested direction is ambiguous.",
      clarification: `I need your decision. Are you leaning toward ${context.availableOptions
        .slice(0, 3)
        .map((option) => option.label.toLowerCase())
        .join(", ")}?`,
      suggestions: context.availableOptions.map((option) => option.label),
    }
  }

  const combined = `${action.intent} ${action.actions.join(" ")} ${action.target ?? ""}`.toLowerCase()
  if (/company_sale|acquisition|sell.*company|google/.test(combined) && !context.playthrough.worldState.flags.acquisitionOffer) {
    return {
      status: "invalid",
      reason: "You do not currently have an acquisition offer or an active buyer.",
      suggestions: context.availableOptions.map((option) => option.label),
    }
  }

  const amount = numericParameter(action, "amount")
  if (
    amount !== undefined &&
    /compensation|service_credit|financial/.test(combined) &&
    amount > context.playthrough.worldState.company.cash
  ) {
    return {
      status: "invalid",
      reason: `The company cannot afford that compensation with ₹${context.playthrough.worldState.company.cash.toLocaleString("en-IN")} available.`,
      suggestions: context.availableOptions.map((option) => option.label),
    }
  }

  const option = findOption(context.availableOptions, action)
  if (!option) {
    return {
      status: "invalid",
      reason: "That action is not feasible in the current situation.",
      suggestions: context.availableOptions.map((candidate) => candidate.label),
    }
  }

  const requestedInvestorAmount = /invest/.test(combined) ? amount : undefined
  const weakLeverage =
    context.playthrough.worldState.metrics.customerTrust < 55 ||
    context.playthrough.worldState.metrics.productStability < 50
  if (requestedInvestorAmount && requestedInvestorAmount > 15_000_000 && weakLeverage) {
    return {
      status: "partial",
      reason: "The requested valuation is above what the company's current leverage supports; Vikram would counter.",
      adjustedAction: action,
      optionId: option.id,
    }
  }

  return { status: "valid", adjustedAction: action, optionId: option.id }
}

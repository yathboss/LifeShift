import type { PlayerDecisionRecord, StateEffect } from "@/types/simulation"

export interface DecisionStyle {
  riskTolerance: number
  peopleFirst: number
  financialCaution: number
  independence: number
  longTermThinking: number
}

const traits: Array<keyof DecisionStyle> = [
  "riskTolerance",
  "peopleFirst",
  "financialCaution",
  "independence",
  "longTermThinking",
]

function boundedStyle(value: number): number {
  return Math.min(95, Math.max(5, Math.round(value)))
}

export function deriveDecisionStyle(decisions: PlayerDecisionRecord[]): DecisionStyle {
  const totals = Object.fromEntries(traits.map((trait) => [trait, 50])) as unknown as DecisionStyle
  for (const decision of decisions) {
    for (const trait of traits) totals[trait] += (decision.tags[trait] ?? 0) * 5
  }
  for (const trait of traits) totals[trait] = boundedStyle(totals[trait])
  return totals
}

function effectWeight(effect: StateEffect): number {
  if (effect.type === "increment") return Math.log10(Math.abs(effect.value) + 1) * 10
  if (effect.type === "set") return typeof effect.value === "number" ? Math.log10(Math.abs(effect.value) + 1) * 8 : 4
  return 5
}

export function getCriticalTurningPoints(decisions: PlayerDecisionRecord[], limit = 3): PlayerDecisionRecord[] {
  return [...decisions]
    .sort(
      (left, right) =>
        right.effectsApplied.reduce((sum, effect) => sum + effectWeight(effect), 0) -
        left.effectsApplied.reduce((sum, effect) => sum + effectWeight(effect), 0),
    )
    .slice(0, limit)
}


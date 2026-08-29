import { evaluateConditions } from "@/lib/simulation/conditions"
import type { EndingDefinition, WorldState } from "@/types/simulation"

export function resolveEnding(state: WorldState, endings: EndingDefinition[]): EndingDefinition {
  const ending = [...endings]
    .sort((left, right) => right.priority - left.priority)
    .find((candidate) => evaluateConditions(state, candidate.conditions))
  if (!ending) throw new Error("Scenario has no matching ending")
  return ending
}


import { evaluateConditions } from "@/lib/simulation/conditions"
import type {
  AnchorNode,
  AnchorVariant,
  Decision,
  DecisionOption,
  ScenarioEvent,
  SimulationScenario,
  WorldState,
} from "@/types/simulation"

export function getAvailableOptions(decision: Decision, state: WorldState): DecisionOption[] {
  if (!evaluateConditions(state, decision.requirements)) return []
  return decision.options.filter((option) => evaluateConditions(state, option.requirements))
}

export function resolveAnchorVariant(anchor: AnchorNode, state: WorldState): AnchorVariant {
  const variant = anchor.variants.find((candidate) => evaluateConditions(state, candidate.conditions))
  if (!variant) throw new Error(`Anchor ${anchor.id} has no matching variant`)
  return variant
}

export function getTriggeredScenarioEvents(
  scenario: SimulationScenario,
  state: WorldState,
  completedEvents: string[],
  queuedEvents: string[],
): ScenarioEvent[] {
  const unavailable = new Set([...completedEvents, ...queuedEvents])
  return scenario.conditionalEvents
    .filter((definition) => !unavailable.has(definition.eventId) && evaluateConditions(state, definition.conditions))
    .sort((left, right) => right.priority - left.priority)
    .map((definition) => scenario.events[definition.eventId])
    .filter((event): event is ScenarioEvent => Boolean(event))
}


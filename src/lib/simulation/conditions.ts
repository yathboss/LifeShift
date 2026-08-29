import { getStateValue } from "@/lib/simulation/effects"
import type { Condition, ConditionGroup, ConditionNode, WorldState } from "@/types/simulation"

function isGroup(condition: ConditionNode): condition is ConditionGroup {
  return "all" in condition || "any" in condition
}

export function evaluateCondition(state: WorldState, condition: Condition): boolean {
  const actual = getStateValue(state, condition.path)
  if (condition.operator === "exists") return actual !== undefined && actual !== null
  if (condition.operator === "eq") return actual === condition.value
  if (condition.operator === "neq") return actual !== condition.value
  if (typeof actual !== "number" || typeof condition.value !== "number") return false
  if (condition.operator === "gt") return actual > condition.value
  if (condition.operator === "gte") return actual >= condition.value
  if (condition.operator === "lt") return actual < condition.value
  return actual <= condition.value
}

export function evaluateConditions(state: WorldState, node?: ConditionNode): boolean {
  if (!node) return true
  if (!isGroup(node)) return evaluateCondition(state, node)
  const allPass = node.all ? node.all.every((condition) => evaluateConditions(state, condition)) : true
  const anyPass = node.any ? node.any.some((condition) => evaluateConditions(state, condition)) : true
  return allPass && anyPass
}


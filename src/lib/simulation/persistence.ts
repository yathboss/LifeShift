import { normalizeWorldState } from "@/lib/simulation/effects"
import type { Playthrough } from "@/types/simulation"

export interface PersistedSimulation {
  playthrough: Playthrough | null
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object"
}

function isValidPlaythrough(value: unknown): value is Playthrough {
  if (!isObject(value) || value.version !== 2 || !isObject(value.worldState)) return false
  const world = value.worldState
  return (
    typeof value.id === "string" &&
    typeof value.currentAnchorId === "string" &&
    typeof value.currentEventId === "string" &&
    typeof value.turn === "number" &&
    Array.isArray(value.decisions) &&
    Array.isArray(value.completedEvents) &&
    Array.isArray(value.eventQueue) &&
    isObject(world.company) &&
    isObject(world.metrics) &&
    isObject(world.relationships) &&
    isObject(world.hiddenState) &&
    isObject(world.flags) &&
    Array.isArray(world.unlockedInformation) &&
    Array.isArray(world.completedEvents) &&
    Array.isArray(world.pendingConsequences)
  )
}

export function migratePersistedSimulation(value: unknown, version: number): PersistedSimulation {
  if (version !== 2 || !isObject(value) || !isValidPlaythrough(value.playthrough)) return { playthrough: null }
  const playthrough = structuredClone(value.playthrough)
  playthrough.worldState = normalizeWorldState(playthrough.worldState)
  playthrough.resolvedConsequences = Array.isArray(playthrough.resolvedConsequences)
    ? playthrough.resolvedConsequences
    : []
  playthrough.ai = isObject(playthrough.ai)
    ? {
        conversations: isObject(playthrough.ai.conversations) ? playthrough.ai.conversations : {},
        negotiations: isObject(playthrough.ai.negotiations) ? playthrough.ai.negotiations : {},
        commitments: Array.isArray(playthrough.ai.commitments) ? playthrough.ai.commitments : [],
        metrics: Array.isArray(playthrough.ai.metrics) ? playthrough.ai.metrics : [],
        ...(typeof playthrough.ai.reflection === "string" ? { reflection: playthrough.ai.reflection } : {}),
      }
    : { conversations: {}, negotiations: {}, commitments: [], metrics: [] }
  return { playthrough }
}

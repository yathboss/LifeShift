import { evaluateConditions } from "@/lib/simulation/conditions"
import { resolveEnding } from "@/lib/simulation/endings"
import { applyStateEffects } from "@/lib/simulation/effects"
import { advanceEnvironmentTime, processEnvironmentEvents } from "@/lib/simulation/environment"
import { getAvailableOptions, getTriggeredScenarioEvents, resolveAnchorVariant } from "@/lib/simulation/events"
import type {
  PendingConsequence,
  PlayerActionInput,
  Playthrough,
  SimulationContext,
  SimulationResult,
  SimulationScenario,
  StateEffect,
  WorldState,
} from "@/types/simulation"

function createId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${random}`
}

function shouldTriggerPending(
  pending: PendingConsequence,
  state: WorldState,
  turn: number,
  currentAnchorId: string,
): boolean {
  if (pending.trigger.type === "after-turns") return turn >= pending.scheduledAtTurn + pending.trigger.turns
  if (pending.trigger.type === "chapter") return currentAnchorId === pending.trigger.chapterId
  return evaluateConditions(state, pending.trigger.conditions)
}

function applyDueConsequences(
  state: WorldState,
  turn: number,
  currentAnchorId: string,
): { state: WorldState; triggered: PendingConsequence[] } {
  const triggered = state.pendingConsequences.filter((pending) => shouldTriggerPending(pending, state, turn, currentAnchorId))
  const remaining = state.pendingConsequences.filter((pending) => !triggered.includes(pending))
  const updated = triggered.reduce((current, pending) => applyStateEffects(current, pending.effects), state)
  updated.pendingConsequences = remaining
  return { state: updated, triggered }
}

function visibleEffects(effects: StateEffect[]): StateEffect[] {
  return effects.filter((effect) => {
    if (effect.type === "unlock") return true
    if (effect.type === "flag") return false
    return !effect.path.startsWith("hiddenState.")
  })
}

function nextLocation(
  scenario: SimulationScenario,
  currentAnchorId: string,
  nextEventId: string | undefined,
  state: WorldState,
): { anchorId: string; eventId: string; complete: boolean } {
  if (nextEventId) return { anchorId: currentAnchorId, eventId: nextEventId, complete: false }
  const anchors = [...scenario.anchors].sort((left, right) => left.order - right.order)
  const currentIndex = anchors.findIndex((anchor) => anchor.id === currentAnchorId)
  const nextAnchor = anchors[currentIndex + 1]
  if (!nextAnchor) return { anchorId: currentAnchorId, eventId: "", complete: true }
  const variant = resolveAnchorVariant(nextAnchor, state)
  return { anchorId: nextAnchor.id, eventId: variant.eventId, complete: false }
}

export const simulationEngine = {
  start(scenario: SimulationScenario): Playthrough {
    return {
      version: 2,
      id: createId("playthrough"),
      experienceId: scenario.id,
      startedAt: Date.now(),
      currentAnchorId: scenario.firstAnchorId,
      currentEventId: scenario.firstEventId,
      turn: 0,
      worldState: structuredClone(scenario.initialState),
      decisions: [],
      completedEvents: [],
      eventQueue: [],
      resolvedConsequences: [],
      ai: { conversations: {}, negotiations: {}, commitments: [], metrics: [] },
      status: "active",
    }
  },

  restart(_playthrough: Playthrough, scenario: SimulationScenario): Playthrough {
    return this.start(scenario)
  },

  getContext(playthrough: Playthrough, scenario: SimulationScenario): SimulationContext {
    const event = scenario.events[playthrough.currentEventId]
    if (!event) throw new Error(`Unknown scenario event: ${playthrough.currentEventId}`)
    return {
      playthrough,
      scenario,
      event,
      availableOptions: event.decision ? getAvailableOptions(event.decision, playthrough.worldState) : [],
    }
  },

  processAction({
    playthrough,
    action,
    scenario,
  }: {
    playthrough: Playthrough
    action: PlayerActionInput
    scenario: SimulationScenario
  }): SimulationResult {
    if (playthrough.status !== "active") throw new Error("This playthrough is no longer active")
    const context = this.getContext(playthrough, scenario)
    if (!context.event.decision) throw new Error(`Event ${context.event.id} does not accept a decision`)
    if (action.eventId && action.eventId !== context.event.id) throw new Error("Action does not match the active event")
    const option = context.availableOptions.find((candidate) => candidate.id === action.optionId)
    if (!option) throw new Error("That action is not available in the current world state")

    const turn = playthrough.turn + 1
    const stateBefore = structuredClone(playthrough.worldState)
    const conditional = option.conditionalEffects?.find((candidate) => evaluateConditions(stateBefore, candidate.conditions))
    const simulationEffects = [...option.effects, ...(option.hiddenEffects ?? []), ...(conditional?.effects ?? [])]
    const timeEffect: StateEffect = { type: "increment", path: "time", value: option.timeCostMinutes ?? 30 }
    const stateChanges = [...simulationEffects, timeEffect]
    let updatedState = applyStateEffects(stateBefore, simulationEffects)
    updatedState = advanceEnvironmentTime(updatedState, timeEffect.value)

    const scheduledConsequences: PendingConsequence[] = (option.consequences ?? []).map((definition) => ({
      ...definition,
      sourceDecisionId: context.event.decision!.id,
      sourceOptionId: option.id,
      scheduledAtTurn: turn,
      presentation: { ...definition.presentation, sourceDecisionId: context.event.decision!.id, delayed: true },
    }))
    updatedState.pendingConsequences = [...updatedState.pendingConsequences, ...scheduledConsequences]

    const location = nextLocation(scenario, playthrough.currentAnchorId, option.nextEventId, updatedState)
    const due = applyDueConsequences(updatedState, turn, location.anchorId)
    updatedState = due.state

    const completedEvents = [...new Set([...playthrough.completedEvents, context.event.id])]
    updatedState.completedEvents = completedEvents
    const delayedEventIds = due.triggered.map((pending) => pending.eventId).filter((id): id is string => Boolean(id))
    const conditionalEvents = getTriggeredScenarioEvents(
      scenario,
      updatedState,
      completedEvents,
      [...playthrough.eventQueue, ...delayedEventIds],
    )
    const eventQueue = [
      ...new Set([...playthrough.eventQueue, ...delayedEventIds, ...conditionalEvents.map((event) => event.id)]),
    ]
    const unlockedEvents = eventQueue
      .filter((eventId) => !playthrough.eventQueue.includes(eventId))
      .map((eventId) => scenario.events[eventId])
      .filter(Boolean)
    updatedState = processEnvironmentEvents(updatedState, unlockedEvents)

    const immediateConsequence = conditional?.consequence ?? option.immediateConsequence
    const decision = {
      id: createId("decision"),
      anchorId: playthrough.currentAnchorId,
      eventId: context.event.id,
      decisionId: context.event.decision.id,
      optionId: option.id,
      optionLabel: option.label,
      freeText: action.freeText,
      timestamp: Date.now(),
      turn,
      stateBefore,
      effectsApplied: stateChanges,
      stateAfter: structuredClone(updatedState),
      tags: option.tags ?? {},
    }
    const ending = location.complete ? resolveEnding(updatedState, scenario.endings) : undefined
    const nextPlaythrough: Playthrough = {
      ...playthrough,
      currentAnchorId: location.anchorId,
      currentEventId: location.complete ? playthrough.currentEventId : location.eventId,
      turn,
      worldState: updatedState,
      decisions: [...playthrough.decisions, decision],
      completedEvents,
      eventQueue,
      resolvedConsequences: [...playthrough.resolvedConsequences, ...due.triggered],
      status: location.complete ? "completed" : "active",
      endingId: ending?.id,
    }

    return {
      interpretedAction: { intent: option.intent, understood: true, confidence: 1, optionId: option.id },
      stateChanges,
      visibleChanges: visibleEffects([...option.effects, ...(conditional?.effects ?? []), timeEffect]),
      updatedState,
      immediateConsequences: [immediateConsequence],
      scheduledConsequences,
      triggeredConsequences: due.triggered,
      unlockedEvents,
      nextAnchor: location.complete ? undefined : location.anchorId,
      playthrough: nextPlaythrough,
    }
  },
}

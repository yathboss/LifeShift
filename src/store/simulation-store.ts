"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { founderExperience } from "@/data/experiences/founder-at-22"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { compactConversationMemory } from "@/lib/ai/memory"
import { trackProductEvent } from "@/lib/analytics"
import { isPlaythroughCompatible, recoverExperienceRuntime, type ExperienceRuntime } from "@/lib/experience/runtime"
import { simulationEngine } from "@/lib/simulation/engine-v2"
import { applyStateEffects } from "@/lib/simulation/effects"
import { advanceEnvironmentTime, completeEnvironmentCalendarEvent, respondToEnvironmentCall } from "@/lib/simulation/environment"
import { resolveAnchorVariant } from "@/lib/simulation/events"
import { MockActionInterpreter } from "@/lib/simulation/interpreters/mock-action-interpreter"
import { migratePersistedSimulation } from "@/lib/simulation/persistence"
import type { AIMetrics, CharacterConversation, ConversationMessage, NegotiationProposal } from "@/types/ai"
import { isPlayerModule, type Experience, type Message, type PlayerModule } from "@/types/lifeshift"
import type { ConsequencePresentation, Playthrough, ScenarioEvent, SimulationScenario, StateEffect } from "@/types/simulation"

type AIStatus = { type: "interpreting" | "character" | "narrating" | "reflecting"; characterId?: string }

interface SimulationState {
  scenario: SimulationScenario
  experience: Experience
  playthrough: Playthrough | null
  activeConsequence: ConsequencePresentation | null
  triggeredConsequences: ConsequencePresentation[]
  newEvents: ScenarioEvent[]
  lastVisibleChanges: StateEffect[]
  interpreterFeedback: string | null
  aiStatus: AIStatus | null
  aiError: string | null
  aiMode: "mock" | "live" | null
  activeModule: PlayerModule
  activeResourceId: string | null
  messages: Message[]
  start: (runtime?: Pick<ExperienceRuntime, "scenario" | "experience">) => void
  choose: (optionId: string, freeText?: string) => void
  chooseCustom: (text: string) => Promise<boolean>
  continueJourney: () => void
  setModule: (module: PlayerModule) => void
  openNotification: (notificationId: string) => void
  openEmail: (emailId: string) => void
  openDocument: (documentId: string) => void
  markConversationRead: (characterId: string) => void
  advanceTime: (minutes: number) => void
  respondToCall: (taskId: string, response: "accept" | "decline") => void
  completeCalendarEvent: (eventId: string) => void
  sendCharacterMessage: (characterId: string, body: string) => Promise<boolean>
  generateReflection: () => Promise<void>
  modifyState: (path: string, value: unknown) => void
  skipToAnchor: (anchorId: string) => void
  triggerEvent: (eventId: string) => void
  dismissEvent: (eventId: string) => void
  restart: () => void
  reset: () => void
}

const interpreter = new MockActionInterpreter()
const founderRuntime: ExperienceRuntime = { schemaVersion: 1, scenario: founderScenario, experience: founderExperience }
let actionController: AbortController | null = null
let narrationController: AbortController | null = null
const chatControllers = new Map<string, AbortController>()

function createId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

function initialConversation(characterId: string, messages: Message[]): CharacterConversation {
  const initial = messages.filter((message) => message.characterId === characterId)
  return {
    characterId,
    messages: initial.map((message, index) => ({
      id: message.id,
      role: message.fromPlayer ? "player" : "character",
      content: message.body,
      timestamp: Date.now() - (initial.length - index) * 1_000,
    })),
    memory: { summary: "", importantFacts: [] },
    unread: initial.filter((message) => message.unread).length,
  }
}

async function jsonRequest<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  })
  const payload = (await response.json()) as T & { error?: { message?: string } }
  if (!response.ok) throw new Error(payload.error?.message ?? "AI request failed")
  return payload
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

function clientFallbackReply(characterId: string, playthrough: Playthrough, experience: Experience): string {
  if (experience.id !== founderExperience.id) {
    const character = experience.characters.find((candidate) => candidate.id === characterId)
    return `${character?.name.split(" ")[0] ?? "They"}: I hear what you're asking. The trade-off I care about is ${character?.personality.slice(0, 2).join(" and ") || "what this choice changes"}. Make your next step concrete.`
  }
  if (characterId === "rohan") {
    return playthrough.worldState.relationships.rohanTrust >= 60
      ? "The immediate issue is contained, but the deeper reliability debt needs protected time. Ask me for the incident sequence and I’ll be specific."
      : "I’ll explain the incident, but I need you to stop making reliability promises before engineering has scoped them."
  }
  if (characterId === "meera") return "I’m willing to discuss a plan, but I need the workload, compensation, and review date to be concrete."
  if (characterId === "sarah") return "I need an owner, a deadline, and a remedy tied to the outage. Put concrete terms in front of me."
  return "Give me a concrete amount, equity percentage, and control position. Then I can tell you whether the terms are investable."
}

function automaticRohanReaction(playthrough: Playthrough, optionId: string): { conversation: ConversationMessage; legacy: Message } | null {
  if (!/investment/.test(optionId)) return null
  const accepted = Boolean(playthrough.worldState.flags.investorAccepted)
  const trust = playthrough.worldState.relationships.rohanTrust
  const content = accepted
    ? trust >= 60
      ? "I don’t love every term, but if this keeps us alive, let’s review the operating boundaries together before the next board conversation."
      : "You finalized the investment without resolving what control means for us. We need to talk before this becomes normal."
    : "I saw the investor decision. Keeping control matters, but we need a credible runway plan now."
  const messageId = createId("reaction")
  return {
    conversation: { id: messageId, role: "character", content, timestamp: Date.now() },
    legacy: { id: messageId, characterId: "rohan", sender: "Rohan", body: content, time: "Now", unread: true },
  }
}

const initialStoreState = {
  scenario: founderScenario,
  experience: founderExperience,
  playthrough: null,
  activeConsequence: null,
  triggeredConsequences: [] as ConsequencePresentation[],
  newEvents: [] as ScenarioEvent[],
  lastVisibleChanges: [] as StateEffect[],
  interpreterFeedback: null,
  aiStatus: null as AIStatus | null,
  aiError: null,
  aiMode: null as "mock" | "live" | null,
  activeModule: "home" as PlayerModule,
  activeResourceId: null as string | null,
  messages: [] as Message[],
}

export const useSimulationStore = create<SimulationState>()(
  persist(
    (set, get) => ({
      ...initialStoreState,
      start: (runtime) => {
        const requested = runtime
          ? { schemaVersion: 1 as const, scenario: runtime.scenario, experience: runtime.experience }
          : { schemaVersion: 1 as const, scenario: get().scenario, experience: get().experience }
        const recovered = recoverExperienceRuntime(requested, founderRuntime)
        const { scenario, experience } = recovered
        const playthrough = simulationEngine.start(scenario)
        const messages = structuredClone(experience.messages)
        for (const character of experience.characters) {
          playthrough.ai.conversations[character.id] = initialConversation(character.id, messages)
        }
        trackProductEvent("experience_started", { experienceId: experience.id, source: experience.id === founderExperience.id ? "catalog" : "creator_preview" })
        set({ ...initialStoreState, scenario, experience, playthrough, messages })
      },
      choose: (optionId, freeText) => {
        const { playthrough, activeConsequence, scenario } = get()
        if (!playthrough || activeConsequence) return
        const result = simulationEngine.processAction({
          playthrough,
          scenario,
          action: { eventId: playthrough.currentEventId, optionId, freeText },
        })
        const commitments = freeText && /\b(promise|commit|won't|will consult|will talk)\b/i.test(freeText)
          ? [...result.playthrough.ai.commitments, freeText.slice(0, 180)].slice(-12)
          : result.playthrough.ai.commitments
        result.playthrough.ai = { ...result.playthrough.ai, commitments }
        trackProductEvent("decision_made", {
          experienceId: result.playthrough.experienceId,
          decisionId: playthrough.currentEventId,
          optionId,
          turn: result.playthrough.turn,
        })
        if (playthrough.status !== "completed" && result.playthrough.status === "completed") {
          trackProductEvent("experience_completed", {
            experienceId: result.playthrough.experienceId,
            endingId: result.playthrough.endingId,
            turns: result.playthrough.turn,
          })
        }
        const reaction = scenario.id === founderScenario.id && playthrough.currentAnchorId === "investor" ? automaticRohanReaction(result.playthrough, optionId) : null
        let messages = get().messages
        if (reaction) {
          const conversation = result.playthrough.ai.conversations.rohan ?? initialConversation("rohan", messages)
          result.playthrough.ai.conversations.rohan = {
            ...conversation,
            messages: [...conversation.messages, reaction.conversation],
            unread: conversation.unread + 1,
          }
          messages = [...messages, reaction.legacy]
        }
        set({
          playthrough: result.playthrough,
          activeConsequence: result.immediateConsequences[0] ?? null,
          triggeredConsequences: result.triggeredConsequences.map((pending) => pending.presentation),
          newEvents: result.unlockedEvents,
          lastVisibleChanges: result.visibleChanges,
          interpreterFeedback: null,
          messages,
        })
      },
      chooseCustom: async (text) => {
        const trimmed = text.trim()
        const { playthrough, activeConsequence, scenario } = get()
        if (!trimmed || !playthrough || activeConsequence) return false
        actionController?.abort()
        actionController = new AbortController()
        set({ aiStatus: { type: "interpreting" }, aiError: null, interpreterFeedback: null })
        try {
          const response = await jsonRequest<{
            feasibility: { status: "valid" | "partial" | "invalid"; optionId?: string; reason?: string; clarification?: string }
            mode: "mock" | "live"
            metrics?: AIMetrics
          }>("/api/ai/interpret-action", { input: trimmed, playthrough, scenario }, actionController.signal)
          if (response.feasibility.status === "invalid" || !response.feasibility.optionId) {
            set({
              aiStatus: null,
              aiMode: response.mode,
              interpreterFeedback: response.feasibility.clarification ?? response.feasibility.reason ?? "That action is not feasible right now.",
            })
            return false
          }
          get().choose(response.feasibility.optionId, trimmed)
          set((state) => ({
            aiStatus: null,
            aiMode: response.mode,
            playthrough: state.playthrough && response.metrics
              ? { ...state.playthrough, ai: { ...state.playthrough.ai, metrics: [...state.playthrough.ai.metrics, response.metrics].slice(-50) } }
              : state.playthrough,
          }))
        } catch (error) {
          if (isAbort(error)) return false
          const context = simulationEngine.getContext(playthrough, scenario)
          const interpreted = await interpreter.interpret({ freeText: trimmed }, context)
          if (!interpreted.understood || !interpreted.optionId) {
            set({
              aiStatus: null,
              aiError: "AI interpretation is unavailable; the safe local interpreter was used.",
              interpreterFeedback: interpreted.feedback ?? "That action is not available yet.",
            })
            return false
          }
          get().choose(interpreted.optionId, trimmed)
          set({ aiStatus: null, aiMode: "mock", aiError: "AI interpretation is unavailable; the safe local interpreter was used." })
        }

        const consequence = get().activeConsequence
        if (consequence) {
          narrationController?.abort()
          narrationController = new AbortController()
          set({ aiStatus: { type: "narrating" } })
          try {
            const narrated = await jsonRequest<{ narrative: string; mode: "mock" | "live"; metrics?: AIMetrics }>(
              "/api/ai/narrate-consequence",
              { facts: { title: consequence.title, narrative: consequence.narrative, visibleChanges: get().lastVisibleChanges, conditions: consequence.notes } },
              narrationController.signal,
            )
            set((state) => ({
              aiStatus: null,
              aiMode: narrated.mode ?? state.aiMode,
              activeConsequence: state.activeConsequence?.id === consequence.id
                ? { ...state.activeConsequence, narrative: narrated.narrative }
                : state.activeConsequence,
              playthrough: state.playthrough && narrated.metrics
                ? { ...state.playthrough, ai: { ...state.playthrough.ai, metrics: [...state.playthrough.ai.metrics, narrated.metrics].slice(-50) } }
                : state.playthrough,
            }))
          } catch (error) {
            if (!isAbort(error)) set({ aiStatus: null })
          }
        }
        return true
      },
      continueJourney: () =>
        set({
          activeConsequence: null,
          triggeredConsequences: [],
          newEvents: [],
          lastVisibleChanges: [],
          interpreterFeedback: null,
          aiStatus: null,
          activeModule: "home",
          activeResourceId: null,
        }),
      setModule: (activeModule) => set({ activeModule, activeResourceId: null }),
      openNotification: (notificationId) => {
        const playthrough = get().playthrough
        const notification = playthrough?.worldState.notifications[notificationId]
        if (!playthrough || !notification) return
        const targetModule = notification.target?.module
        const resourceId = notification.target?.resourceId
        const effects: StateEffect[] = [
          { type: "set", path: `notifications.${notificationId}.read`, value: true },
        ]
        if (targetModule === "email" && resourceId && playthrough.worldState.emails[resourceId]) {
          effects.push({ type: "set", path: `emails.${resourceId}.read`, value: true })
        }
        if (targetModule === "files" && resourceId && playthrough.worldState.documents[resourceId]) {
          const document = playthrough.worldState.documents[resourceId]
          effects.push({ type: "set", path: `documents.${resourceId}.opened`, value: true })
          effects.push(...(document.unlockFlags ?? []).map((key): StateEffect => ({ type: "flag", key, value: true })))
        }
        const worldState = applyStateEffects(playthrough.worldState, effects)
        set({
          playthrough: { ...playthrough, worldState },
          ...(targetModule && isPlayerModule(targetModule)
            ? { activeModule: targetModule, activeResourceId: resourceId ?? null }
            : {}),
        })
      },
      openEmail: (emailId) => {
        const playthrough = get().playthrough
        if (!playthrough?.worldState.emails[emailId]) return
        const worldState = applyStateEffects(playthrough.worldState, [
          { type: "set", path: `emails.${emailId}.read`, value: true },
        ])
        set({ playthrough: { ...playthrough, worldState }, activeModule: "email", activeResourceId: emailId })
      },
      openDocument: (documentId) => {
        const playthrough = get().playthrough
        const document = playthrough?.worldState.documents[documentId]
        if (!playthrough || !document) return
        const effects: StateEffect[] = [
          { type: "set", path: `documents.${documentId}.opened`, value: true },
          ...(document.unlockFlags ?? []).map((key): StateEffect => ({ type: "flag", key, value: true })),
        ]
        const worldState = applyStateEffects(playthrough.worldState, effects)
        set({ playthrough: { ...playthrough, worldState }, activeModule: "files", activeResourceId: documentId })
      },
      markConversationRead: (characterId) => {
        const playthrough = get().playthrough
        if (!playthrough) return
        const conversation = playthrough.ai.conversations[characterId]
        set({
          messages: get().messages.map((message) =>
            message.characterId === characterId ? { ...message, unread: false } : message,
          ),
          playthrough: conversation
            ? {
                ...playthrough,
                ai: {
                  ...playthrough.ai,
                  conversations: {
                    ...playthrough.ai.conversations,
                    [characterId]: { ...conversation, unread: 0 },
                  },
                },
              }
            : playthrough,
        })
      },
      advanceTime: (minutes) => {
        const playthrough = get().playthrough
        if (!playthrough) return
        set({ playthrough: { ...playthrough, worldState: advanceEnvironmentTime(playthrough.worldState, minutes) } })
      },
      respondToCall: (taskId, response) => {
        const playthrough = get().playthrough
        if (!playthrough) return
        set({
          playthrough: {
            ...playthrough,
            worldState: respondToEnvironmentCall(playthrough.worldState, taskId, response),
          },
        })
      },
      completeCalendarEvent: (eventId) => {
        const playthrough = get().playthrough
        if (!playthrough) return
        set({
          playthrough: {
            ...playthrough,
            worldState: completeEnvironmentCalendarEvent(playthrough.worldState, eventId),
          },
        })
      },
      sendCharacterMessage: async (characterId, body) => {
        const trimmed = body.trim()
        const playthrough = get().playthrough
        if (!trimmed || !playthrough) return false
        chatControllers.get(characterId)?.abort()
        const controller = new AbortController()
        chatControllers.set(characterId, controller)
        const conversation = playthrough.ai.conversations[characterId] ?? initialConversation(characterId, get().messages)
        const player: ConversationMessage = { id: createId("player"), role: "player", content: trimmed, timestamp: Date.now() }
        const messages = [...conversation.messages, player]
        const legacyPlayer: Message = { id: player.id, characterId, sender: "You", body: trimmed, time: "Now", fromPlayer: true }
        set((state) => ({
          aiStatus: { type: "character", characterId },
          aiError: null,
          messages: [...state.messages, legacyPlayer],
          playthrough: state.playthrough
            ? {
                ...state.playthrough,
                ai: {
                  ...state.playthrough.ai,
                  conversations: { ...state.playthrough.ai.conversations, [characterId]: { ...conversation, messages, unread: 0 } },
                },
              }
            : state.playthrough,
        }))
        let response: {
          message: string
          rememberedFacts?: string[]
          proposal?: NegotiationProposal
          proposalStatus?: "accepted" | "rejected" | "counteroffer" | "needs_information"
          mode?: "mock" | "live"
          metrics?: AIMetrics
        }
        let usedFallback = false
        try {
          const runtimeCharacter = get().experience.characters.find((character) => character.id === characterId)
          response = await jsonRequest(
            "/api/ai/character-message",
            {
              characterId,
              ...(get().experience.id !== founderExperience.id && runtimeCharacter
                ? { character: {
                    id: runtimeCharacter.id,
                    name: runtimeCharacter.name,
                    role: runtimeCharacter.role,
                    personality: runtimeCharacter.personality,
                    goals: [`Act consistently with the ${runtimeCharacter.relationship ?? "story"} relationship`],
                    concerns: runtimeCharacter.personality,
                    communicationStyle: `Speak as ${runtimeCharacter.name} in a concise, grounded way.`,
                    knowledge: ["Only the current generated story context and shared conversation facts"],
                    relationshipStatePath: "",
                  } }
                : {}),
              message: trimmed,
              playthrough,
              scenario: get().scenario,
              messages: messages.slice(-10),
              memory: conversation.memory,
            },
            controller.signal,
          )
        } catch (error) {
          if (isAbort(error)) return false
          usedFallback = true
          response = { message: clientFallbackReply(characterId, playthrough, get().experience), mode: "mock" }
        }
        const current = get().playthrough
        if (!current) return false
        const latest = current.ai.conversations[characterId] ?? conversation
        const reply: ConversationMessage = { id: createId("character"), role: "character", content: response.message, timestamp: Date.now() }
        const updatedMessages = [...latest.messages, reply]
        const memory = compactConversationMemory(updatedMessages, {
          ...latest.memory,
          importantFacts: [...new Set([...latest.memory.importantFacts, ...(response.rememberedFacts ?? [])])].slice(-12),
        })
        const characterName = get().experience.characters.find((character) => character.id === characterId)?.name.split(" ")[0] ?? "Character"
        const legacyReply: Message = { id: reply.id, characterId, sender: characterName, body: response.message, time: "Now" }
        const previousNegotiation = current.ai.negotiations[characterId] ?? { rounds: 0, previousOffers: [], status: "active" as const }
        const negotiation = response.proposal
          ? {
              rounds: previousNegotiation.rounds + 1,
              currentOffer: response.proposal,
              previousOffers: previousNegotiation.currentOffer
                ? [...previousNegotiation.previousOffers, previousNegotiation.currentOffer].slice(-10)
                : previousNegotiation.previousOffers,
              status: response.proposalStatus === "accepted" ? "accepted" as const : response.proposalStatus === "rejected" ? "rejected" as const : "active" as const,
              lastOutcome: response.proposalStatus,
            }
          : previousNegotiation
        set((state) => ({
          aiStatus: null,
          aiMode: response.mode ?? state.aiMode,
          aiError: usedFallback ? "The live character service was unavailable; a grounded local reply was used." : null,
          messages: [...state.messages, legacyReply],
          playthrough: state.playthrough
            ? {
                ...state.playthrough,
                ai: {
                  ...state.playthrough.ai,
                  conversations: { ...state.playthrough.ai.conversations, [characterId]: { ...latest, messages: updatedMessages, memory, unread: 0 } },
                  negotiations: { ...state.playthrough.ai.negotiations, [characterId]: negotiation },
                  metrics: response.metrics ? [...state.playthrough.ai.metrics, response.metrics].slice(-50) : state.playthrough.ai.metrics,
                },
              }
            : state.playthrough,
        }))
        return true
      },
      generateReflection: async () => {
        const playthrough = get().playthrough
        if (!playthrough || playthrough.status !== "completed" || playthrough.ai.reflection || get().aiStatus) return
        set({ aiStatus: { type: "reflecting" } })
        const deterministic = `Across this playthrough, your choices emphasized ${playthrough.decisions
          .slice(-3)
          .map((decision) => decision.optionLabel.toLowerCase())
          .join(", ")}. This describes this path, not your personality.`
        try {
          const response = await jsonRequest<{ narrative: string; mode: "mock" | "live" }>("/api/ai/narrate-consequence", {
            facts: { title: "Reflection on this playthrough", narrative: deterministic, visibleChanges: [] },
          })
          set((state) => ({
            aiStatus: null,
            aiMode: response.mode,
            playthrough: state.playthrough ? { ...state.playthrough, ai: { ...state.playthrough.ai, reflection: response.narrative } } : state.playthrough,
          }))
        } catch {
          set((state) => ({
            aiStatus: null,
            playthrough: state.playthrough ? { ...state.playthrough, ai: { ...state.playthrough.ai, reflection: deterministic } } : state.playthrough,
          }))
        }
      },
      modifyState: (path, value) => {
        const playthrough = get().playthrough
        if (!playthrough) return
        set({ playthrough: { ...playthrough, worldState: applyStateEffects(playthrough.worldState, [{ type: "set", path, value }]) } })
      },
      skipToAnchor: (anchorId) => {
        const playthrough = get().playthrough
        const anchor = get().scenario.anchors.find((candidate) => candidate.id === anchorId)
        if (!playthrough || !anchor) return
        const variant = resolveAnchorVariant(anchor, playthrough.worldState)
        set({
          playthrough: { ...playthrough, currentAnchorId: anchor.id, currentEventId: variant.eventId, status: "active", endingId: undefined },
          activeConsequence: null,
          interpreterFeedback: null,
          aiStatus: null,
          aiError: null,
        })
      },
      triggerEvent: (eventId) => {
        const playthrough = get().playthrough
        const event = get().scenario.events[eventId]
        if (!playthrough || !event || playthrough.eventQueue.includes(eventId)) return
        set({ playthrough: { ...playthrough, eventQueue: [...playthrough.eventQueue, eventId] }, newEvents: [...get().newEvents, event] })
      },
      dismissEvent: (eventId) => set({ newEvents: get().newEvents.filter((event) => event.id !== eventId) }),
      restart: () => get().start(),
      reset: () => {
        actionController?.abort()
        narrationController?.abort()
        for (const controller of chatControllers.values()) controller.abort()
        chatControllers.clear()
        set(initialStoreState)
      },
    }),
    {
      name: "lifeshift-founder-session",
      version: 2,
      migrate: (persisted, version) => ({ ...initialStoreState, ...migratePersistedSimulation(persisted, version) }),
      merge: (persisted, current) => {
        const candidate = persisted as Partial<SimulationState>
        const migrated = migratePersistedSimulation(candidate, 2)
        const runtime = recoverExperienceRuntime({
          schemaVersion: 1,
          scenario: candidate.scenario,
          experience: candidate.experience,
        }, founderRuntime)
        const playthrough = isPlaythroughCompatible(runtime, migrated.playthrough) ? migrated.playthrough : null
        const characterIds = new Set(runtime.experience.characters.map((character) => character.id))
        const messages = Array.isArray(candidate.messages) && candidate.messages.every((message) =>
          message && typeof message.id === "string" && typeof message.body === "string" && characterIds.has(message.characterId),
        ) ? candidate.messages : structuredClone(runtime.experience.messages)
        const activeModule = candidate.activeModule && isPlayerModule(candidate.activeModule) && runtime.experience.modules.includes(candidate.activeModule)
          ? candidate.activeModule
          : "home"
        return {
          ...current,
          scenario: runtime.scenario,
          experience: runtime.experience,
          playthrough,
          messages,
          activeModule,
          aiMode: candidate.aiMode === "mock" || candidate.aiMode === "live" ? candidate.aiMode : null,
          activeConsequence: null,
          triggeredConsequences: [],
          newEvents: [],
          lastVisibleChanges: [],
          interpreterFeedback: null,
          aiStatus: null,
          aiError: null,
          activeResourceId: null,
        }
      },
      partialize: (state) => ({ playthrough: state.playthrough, scenario: state.scenario, experience: state.experience, activeModule: state.activeModule, messages: state.messages, aiMode: state.aiMode }),
    },
  ),
)

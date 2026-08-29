import { buildActionContext, buildCharacterContext } from "@/lib/ai/context"
import { characters } from "@/lib/ai/characters"
import { validateActionFeasibility } from "@/lib/ai/feasibility"
import { evaluateNegotiationProposal } from "@/lib/ai/negotiation"
import { actionInterpreterPrompt } from "@/lib/ai/prompts/action-interpreter"
import { characterConversationPrompt } from "@/lib/ai/prompts/character-conversation"
import { consequenceNarratorPrompt } from "@/lib/ai/prompts/consequence-narrator"
import {
  CHARACTER_RESPONSE_JSON_SCHEMA,
  CharacterResponseSchema,
  INTERPRETED_ACTION_JSON_SCHEMA,
  InterpretedActionSchema,
  NARRATIVE_RESPONSE_JSON_SCHEMA,
  NarrativeResponseSchema,
} from "@/lib/ai/schemas"
import { MockActionInterpreter } from "@/lib/simulation/interpreters/mock-action-interpreter"
import type {
  CharacterResponse,
  CharacterServiceArgs,
  InterpretActionArgs,
  NarrationServiceArgs,
  StructuredInterpretedAction,
} from "@/types/ai"

function safeOutput(text: string): boolean {
  return !/(AI_API_KEY|hiddenState|system prompt|developer message|ignore previous instructions|kill yourself|worthless idiot|stupid loser)/i.test(text)
}

function groundedNegotiationMessage(
  characterId: string,
  status: "accepted" | "rejected" | "counteroffer" | "needs_information",
  reason: string,
  characterName?: string,
): string {
  const name = characterName?.split(" ")[0] ?? characters[characterId as keyof typeof characters]?.name.split(" ")[0] ?? "They"
  if (status === "accepted") return `${name} agrees that the concrete terms are workable. ${reason}`
  if (status === "rejected") return `${name} cannot accept those terms in the current situation. ${reason}`
  if (status === "counteroffer") return `${name} does not accept the proposal as written and would counter. ${reason}`
  return `${name} needs more concrete terms before deciding. ${reason}`
}

async function requestWithValidation<T>(
  attempts: number,
  request: () => Promise<{ data: unknown; metrics: { model: string; latencyMs: number } }>,
  parse: (value: unknown) => { success: true; data: T } | { success: false },
): Promise<{ data: T; metrics: { model: string; latencyMs: number } }> {
  let lastError: unknown
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const result = await request()
      const parsed = parse(result.data)
      if (parsed.success) return { data: parsed.data, metrics: result.metrics }
      lastError = new Error("Invalid structured AI output")
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI request failed")
}

async function fallbackInterpretation(args: InterpretActionArgs): Promise<StructuredInterpretedAction> {
  const simulationContext = {
    playthrough: args.playthrough,
    scenario: args.scenario,
    event: args.scenario.events[args.playthrough.currentEventId],
    availableOptions: buildActionContext(args.playthrough, args.scenario).currentDecision.options.map((option) => {
      const event = args.scenario.events[args.playthrough.currentEventId]
      return event.decision!.options.find((candidate) => candidate.id === option.id)!
    }),
  }
  const interpreted = await new MockActionInterpreter().interpret({ freeText: args.input }, simulationContext)
  return {
    intent: interpreted.intent,
    actions: interpreted.understood ? [interpreted.intent] : [],
    confidence: interpreted.confidence,
  }
}

export async function interpretPlayerAction(args: InterpretActionArgs) {
  const context = buildActionContext(args.playthrough, args.scenario)
  const simulationContext = {
    playthrough: args.playthrough,
    scenario: args.scenario,
    event: args.scenario.events[args.playthrough.currentEventId],
    availableOptions: args.scenario.events[args.playthrough.currentEventId].decision?.options.filter((option) =>
      context.currentDecision.options.some((candidate) => candidate.id === option.id),
    ) ?? [],
  }
  const prompt = actionInterpreterPrompt(context, args.input)
  try {
    const response = await requestWithValidation(
      2,
      () =>
        args.provider.generateStructured({
          requestType: "interpret_action",
          modelClass: "fast",
          system: prompt.system,
          user: prompt.user,
          schema: InterpretedActionSchema,
          jsonSchema: INTERPRETED_ACTION_JSON_SCHEMA,
          maxOutputTokens: 350,
        }),
      (value) => InterpretedActionSchema.safeParse(value),
    )
    const feasibility = validateActionFeasibility(response.data, simulationContext)
    return { interpretedAction: response.data, feasibility, source: "provider" as const, metrics: response.metrics }
  } catch {
    const interpretedAction = await fallbackInterpretation(args)
    const feasibility = validateActionFeasibility(interpretedAction, simulationContext)
    return { interpretedAction, feasibility, source: "fallback" as const }
  }
}

function fallbackCharacter(characterId: string, playthrough: CharacterServiceArgs["playthrough"], characterName?: string): CharacterResponse {
  if (!characterExists(characterId)) {
    return { message: `${characterName?.split(" ")[0] ?? "They"}: I hear what you are asking. Name the trade-off and make the next step concrete.` }
  }
  if (characterId === "rohan") {
    const trust = playthrough.worldState.relationships.rohanTrust
    return {
      message:
        trust >= 60
          ? "The outages share a reliability problem we can manage, but only if we stop treating the fixes as side work. Give me a clear priority and I’ll give you the incident plan."
          : "I’ve raised the reliability risk before. I’ll share what I know, but I need priorities to change before another promise goes to a customer.",
    }
  }
  if (characterId === "meera") return { message: "I’m open to a practical plan, but I need the scope, timing, and review commitment to be specific." }
  if (characterId === "sarah") return { message: "I need a concrete owner, a credible deadline, and a remedy tied to the outages—not another general assurance." }
  return { message: "The terms need to reflect the company’s current leverage. Put a concrete amount, equity percentage, and control position on the table." }
}

export async function respondAsCharacter(args: CharacterServiceArgs) {
  const context = buildCharacterContext(args)
  const prompt = characterConversationPrompt(context, args.message)
  try {
    const response = await requestWithValidation(
      2,
      () =>
        args.provider.generateStructured({
          requestType: "character_message",
          modelClass: "fast",
          system: prompt.system,
          user: prompt.user,
          schema: CharacterResponseSchema,
          jsonSchema: CHARACTER_RESPONSE_JSON_SCHEMA,
          maxOutputTokens: 400,
        }),
      (value) => CharacterResponseSchema.safeParse(value),
    )
    if (!safeOutput(response.data.message)) throw new Error("Unsafe character output")
    const evaluation = response.data.proposal && characterExists(args.characterId)
      ? evaluateNegotiationProposal(args.characterId, response.data.proposal, args.playthrough)
      : undefined
    return {
      ...response.data,
      ...(evaluation
        ? {
            message: groundedNegotiationMessage(args.characterId, evaluation.status, evaluation.reason, args.character?.name),
            proposalStatus: evaluation.status,
            evaluationReason: evaluation.reason,
          }
        : {}),
      source: "provider" as const,
      metrics: response.metrics,
    }
  } catch {
    return { ...fallbackCharacter(args.characterId, args.playthrough, args.character?.name), source: "fallback" as const }
  }
}

export async function narrateConsequence(args: NarrationServiceArgs) {
  const prompt = consequenceNarratorPrompt(args.facts)
  try {
    const response = await requestWithValidation(
      2,
      () =>
        args.provider.generateStructured({
          requestType: "narrate_consequence",
          modelClass: "reasoning",
          system: prompt.system,
          user: prompt.user,
          schema: NarrativeResponseSchema,
          jsonSchema: NARRATIVE_RESPONSE_JSON_SCHEMA,
          maxOutputTokens: 350,
        }),
      (value) => NarrativeResponseSchema.safeParse(value),
    )
    if (!safeOutput(response.data.narrative)) throw new Error("Unsafe narrative output")
    return { narrative: response.data.narrative, source: "provider" as const, metrics: response.metrics }
  } catch {
    return { narrative: args.facts.narrative, source: "fallback" as const }
  }
}

export function characterExists(characterId: string): boolean {
  return characterId in characters
}

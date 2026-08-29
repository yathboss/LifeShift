import type { z } from "zod"
import type { ConsequencePresentation, Playthrough, SimulationScenario, StateEffect } from "@/types/simulation"

export type AIModelClass = "fast" | "reasoning"
export type AIParameter = string | number | boolean

export interface AIUsage {
  input?: number
  output?: number
  total?: number
}

export interface AIMetrics {
  requestType?: string
  model: string
  latencyMs: number
  tokens?: AIUsage
  success?: boolean
  errorCode?: string
}

export interface AIResult<T> {
  data: T
  metrics: AIMetrics
}

interface BaseAIRequest {
  requestType: string
  modelClass: AIModelClass
  system: string
  user: string
  maxOutputTokens: number
  signal?: AbortSignal
}

export interface StructuredAIRequest<T> extends BaseAIRequest {
  schema: z.ZodType<T>
  jsonSchema: Record<string, unknown>
}

export type TextAIRequest = BaseAIRequest

export interface AIProvider {
  readonly name: string
  generateStructured<T>(request: StructuredAIRequest<T>): Promise<AIResult<T>>
  generateText(request: TextAIRequest): Promise<AIResult<string>>
}

export interface StructuredInterpretedAction {
  intent: string
  target?: string
  actions: string[]
  parameters?: Record<string, AIParameter>
  tone?: string
  reasoningSummary?: string
  confidence: number
}

export interface ActionFeasibility {
  status: "valid" | "partial" | "invalid"
  reason?: string
  clarification?: string
  adjustedAction?: StructuredInterpretedAction
  optionId?: string
  suggestions?: string[]
}

export type ConversationRole = "player" | "character" | "system"

export interface ConversationMessage {
  id: string
  role: ConversationRole
  content: string
  timestamp: number
}

export interface ConversationMemory {
  summary: string
  importantFacts: string[]
}

export interface CharacterConversation {
  characterId: string
  messages: ConversationMessage[]
  memory: ConversationMemory
  unread: number
}

export interface CharacterDefinition {
  id: string
  name: string
  role: string
  personality: string[]
  goals: string[]
  concerns: string[]
  communicationStyle: string
  knowledge: string[]
  privateKnowledge?: string[]
  relationshipStatePath: string
}

export interface NegotiationProposal {
  amount?: number
  equityPercent?: number
  serviceCreditPercent?: number
  extensionDays?: number
  deadlineHours?: number
  boardSeat?: "none" | "observer" | "voting"
  vetoRights?: boolean
  salaryIncrease?: number
  equityOffer?: number
  reviewCondition?: string
}

export interface NegotiationState {
  rounds: number
  currentOffer?: NegotiationProposal
  previousOffers: NegotiationProposal[]
  status: "active" | "accepted" | "rejected" | "walked-away"
  lastOutcome?: "accepted" | "rejected" | "counteroffer" | "needs_information"
}

export interface CharacterResponse {
  message: string
  proposal?: NegotiationProposal
  proposalStatus?: "accepted" | "rejected" | "counteroffer" | "needs_information"
  rememberedFacts?: string[]
}

export interface NarrativeFacts {
  title: string
  narrative: string
  visibleChanges: StateEffect[]
  conditions?: string[]
  playerTone?: string
}

export interface PersistedAIState {
  conversations: Record<string, CharacterConversation>
  negotiations: Record<string, NegotiationState>
  commitments: string[]
  metrics: AIMetrics[]
  reflection?: string
}

export interface InterpretActionArgs {
  input: string
  playthrough: Playthrough
  scenario: SimulationScenario
  provider: AIProvider
}

export interface CharacterServiceArgs {
  characterId: string
  character?: CharacterDefinition
  message: string
  playthrough: Playthrough
  scenario: SimulationScenario
  messages: ConversationMessage[]
  memory: ConversationMemory
  provider: AIProvider
}

export interface NarrationServiceArgs {
  facts: NarrativeFacts
  provider: AIProvider
}

export interface NarratedConsequence extends ConsequencePresentation {
  source: "provider" | "fallback"
}

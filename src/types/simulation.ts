import type { Email, CalendarEvent, DocumentResource, LifeNotification, AttentionItem } from "./environment"

export type Primitive = boolean | string | number | null

export interface CompanyState {
  cash: number
  monthlyRevenue: number
  monthlyExpenses: number
  customers: number
  teamSize: number
  valuation?: number
  founderEquity: number
  operating: boolean
}

export interface VisibleMetrics {
  customerTrust: number
  teamMorale: number
  investorConfidence: number
  founderStress: number
  productStability: number
  publicReputation: number
}

export interface RelationshipState {
  rohanTrust: number
  meeraTrust: number
  sarahTrust: number
  vikramTrust: number
}

export interface HiddenState {
  rohanResentment: number
  meeraFlightRisk: number
  investorDesperation: number
  founderBurnout: number
  novaRetailChurnRisk: number
  teamLoyalty: number
  technicalDebt: number
  relationshipTension: number
}

export interface WorldState {
  day: number
  time: number // minutes since midnight (e.g. 9 * 60 + 42 = 582)
  company: CompanyState
  metrics: VisibleMetrics
  relationships: RelationshipState
  hiddenState: HiddenState
  flags: Record<string, boolean | string | number>
  inventory: Record<string, number>
  unlockedInformation: string[]
  completedEvents: string[]
  pendingConsequences: PendingConsequence[]
  // LifeOS Environment State
  emails: Record<string, Email>
  calendar: Record<string, CalendarEvent>
  documents: Record<string, DocumentResource>
  notifications: Record<string, LifeNotification>
  tasks: Record<string, AttentionItem>
}

export type StateEffect =
  | { type: "increment"; path: string; value: number }
  | { type: "set"; path: string; value: unknown }
  | { type: "unlock"; target: string }
  | { type: "flag"; key: string; value: boolean | string | number }

export interface Condition {
  path: string
  operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "exists"
  value?: unknown
}

export interface ConditionGroup {
  all?: ConditionNode[]
  any?: ConditionNode[]
}

export type ConditionNode = Condition | ConditionGroup

export type TriggerDefinition =
  | { type: "after-event"; eventId: string }
  | { type: "condition"; conditions: ConditionNode }
  | { type: "after-turns"; turns: number }
  | { type: "flag"; key: string; value: unknown }
  | { type: "chapter"; chapterId: string }

export interface ConsequencePresentation {
  id: string
  eyebrow: string
  title: string
  narrative: string
  notes?: string[]
  sourceDecisionId?: string
  delayed?: boolean
}

export interface PendingConsequence {
  id: string
  sourceDecisionId: string
  sourceOptionId: string
  trigger: Extract<TriggerDefinition, { type: "after-turns" | "condition" | "chapter" }>
  scheduledAtTurn: number
  effects: StateEffect[]
  eventId?: string
  presentation: ConsequencePresentation
}

export interface ConsequenceDefinition {
  id: string
  trigger: PendingConsequence["trigger"]
  effects: StateEffect[]
  eventId?: string
  presentation: ConsequencePresentation
}

export interface ConditionalEffectSet {
  conditions: ConditionNode
  effects: StateEffect[]
  consequence: ConsequencePresentation
}

export type MockIntent =
  | "accept"
  | "reject"
  | "negotiate"
  | "delay"
  | "investigate"
  | "delegate"
  | "support"
  | "unknown"

export interface DecisionOption {
  id: string
  label: string
  description?: string
  intent: Exclude<MockIntent, "unknown">
  requirements?: ConditionNode
  effects: StateEffect[]
  hiddenEffects?: StateEffect[]
  consequences?: ConsequenceDefinition[]
  conditionalEffects?: ConditionalEffectSet[]
  immediateConsequence: ConsequencePresentation
  tags?: Record<string, number>
  timeCostMinutes?: number
  nextEventId?: string
}

export interface Decision {
  id: string
  prompt: string
  description?: string
  options: DecisionOption[]
  allowFreeText: boolean
  requirements?: ConditionNode
  expiresAt?: string
  metadata?: Record<string, unknown>
}

export interface ScenarioEvent {
  id: string
  anchorId: string
  title: string
  description: string
  type: "message" | "email" | "notification" | "meeting" | "decision" | "system"
  trigger?: TriggerDefinition
  decision?: Decision
  effects?: StateEffect[]
  unlocks?: string[]
  priority?: number
}

export interface ScenarioContent {
  eyebrow: string
  title: string
  description: string
  signal?: string
}

export interface AnchorVariant {
  id: string
  conditions?: ConditionNode
  content: ScenarioContent
  eventId: string
}

export interface AnchorNode {
  id: string
  title: string
  order: number
  variants: AnchorVariant[]
}

export interface EndingDefinition {
  id: string
  label: string
  title: string
  description: string
  conditions: ConditionNode
  priority: number
}

export interface ConditionalScenarioEvent {
  eventId: string
  conditions: ConditionNode
  priority: number
}

export interface SimulationScenario {
  id: string
  slug: string
  version: number
  firstAnchorId: string
  firstEventId: string
  initialState: WorldState
  anchors: AnchorNode[]
  events: Record<string, ScenarioEvent>
  conditionalEvents: ConditionalScenarioEvent[]
  endings: EndingDefinition[]
}

export interface PlayerDecisionRecord {
  id: string
  anchorId: string
  eventId: string
  decisionId: string
  optionId?: string
  optionLabel: string
  freeText?: string
  timestamp: number
  turn: number
  stateBefore: WorldState
  effectsApplied: StateEffect[]
  stateAfter: WorldState
  tags: Record<string, number>
}

export interface Playthrough {
  version: 2
  id: string
  experienceId: string
  startedAt: number
  currentAnchorId: string
  currentEventId: string
  turn: number
  worldState: WorldState
  decisions: PlayerDecisionRecord[]
  completedEvents: string[]
  eventQueue: string[]
  resolvedConsequences: PendingConsequence[]
  ai: PersistedAIState
  status: "active" | "completed" | "abandoned"
  endingId?: string
}

export interface PlayerActionInput {
  eventId?: string
  optionId?: string
  freeText?: string
}

export interface InterpretedAction {
  intent: MockIntent
  understood: boolean
  confidence: number
  optionId?: string
  feedback?: string
}

export interface SimulationContext {
  playthrough: Playthrough
  scenario: SimulationScenario
  event: ScenarioEvent
  availableOptions: DecisionOption[]
}

export interface ActionInterpreter {
  interpret(input: PlayerActionInput, context: SimulationContext): Promise<InterpretedAction>
}

export interface SimulationResult {
  interpretedAction: InterpretedAction
  stateChanges: StateEffect[]
  visibleChanges: StateEffect[]
  updatedState: WorldState
  immediateConsequences: ConsequencePresentation[]
  scheduledConsequences: PendingConsequence[]
  triggeredConsequences: PendingConsequence[]
  unlockedEvents: ScenarioEvent[]
  nextAnchor?: string
  playthrough: Playthrough
}
import type { PersistedAIState } from "@/types/ai"

export type StoryType = "Inspired Scenario" | "Verified Story" | "Documented Experience" | "LifeShift Original"

export const playerModules = ["home", "messages", "email", "calls", "finance", "team", "customers", "calendar", "files"] as const

export type PlayerModule = (typeof playerModules)[number]

export function isPlayerModule(value: string): value is PlayerModule {
  return playerModules.includes(value as PlayerModule)
}

export type EndingId = "strong" | "survival" | "high-growth" | "collapse"

export interface WorldState {
  cash: number
  runway: number
  revenue: number
  teamSize: number
  customers: number
  customerTrust: number
  teamMorale: number
  stress: number
  investorConfidence: number
  founderEquity: number
  cofounderTrust: number
}

export interface Character {
  id: string
  name: string
  initials: string
  role: string
  personality: string[]
  relationship?: string
  tone: "cyan" | "violet" | "amber" | "rose"
}

export interface Message {
  id: string
  characterId: string
  sender: string
  body: string
  time: string
  unread?: boolean
  fromPlayer?: boolean
  attachments?: import("@/types/environment").Attachment[]
}

export interface Email {
  id: string
  sender: string
  subject: string
  preview: string
  body: string[]
  time: string
  unread?: boolean
  urgent?: boolean
}

export interface TeamMember {
  id: string
  name: string
  role: string
  workload: "Low" | "Balanced" | "High" | "Critical"
  morale: number
  salary: number
  status: string
}

export interface Customer {
  id: string
  name: string
  revenueShare: number
  trust: number
  churnRisk: "LOW" | "MEDIUM" | "HIGH"
  status: string
}

export interface CalendarEvent {
  id: string
  day: string
  time: string
  title: string
  kind: "customer" | "team" | "engineering" | "investor"
}

export interface Consequence {
  eyebrow: string
  title: string
  narrative: string
  stateChanges: Partial<WorldState>
  notes: string[]
}

export interface DecisionOption {
  id: string
  label: string
  description: string
  intent: string
  outcome: Consequence
}

export interface Decision {
  id: string
  prompt: string
  helper: string
  suggestions: DecisionOption[]
  allowFreeText: boolean
}

export interface Chapter {
  id: string
  title: string
  description: string
  eventTitle: string
  eventBody: string
  urgency: "urgent" | "high" | "measured"
  investigate: PlayerModule[]
  decision: Decision
}

export interface OriginalTimelineEntry {
  chapterId: string
  title: string
  choice: string
  why: string
  outcome: string
}

export interface Ending {
  id: EndingId
  label: string
  title: string
  description: string
}

export interface ExperienceSummary {
  id: string
  slug: string
  title: string
  description: string
  category: string
  duration: number
  players: string
  storyType: StoryType
  playable: boolean
  accent: string
  initials: string
  featuredLine: string
}

export interface Experience extends ExperienceSummary {
  difficulty: string
  protagonist: {
    name: string
    age: number
    location: string
    role: string
    day: number
  }
  whatYouWillFace: string[]
  modules: PlayerModule[]
  initialState: WorldState
  characters: Character[]
  messages: Message[]
  emails: Email[]
  team: TeamMember[]
  customers: Customer[]
  calendar: CalendarEvent[]
  chapters: Chapter[]
  originalTimeline: OriginalTimelineEntry[]
  endings: Ending[]
}

export interface PlayerDecision {
  chapterId: string
  chapterTitle: string
  optionId: string
  label: string
  customText?: string
  outcome: Consequence
}

export interface InterpretedAction {
  actionType: "negotiate" | "delegate" | "support" | "reject" | "accept" | "investigate"
  target: "customer" | "team" | "investor" | "cofounder" | "situation"
  confidence: number
}

export interface DecisionProfile {
  riskTolerance: number
  peopleFirst: number
  financialCaution: number
  independence: number
  longTermThinking: number
}

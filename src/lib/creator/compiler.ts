import type { Experience, Message, PlayerModule, StoryType } from "@/types/lifeshift"
import type { SimulationScenario, StateEffect, WorldState } from "@/types/simulation"
import { CreatorDraftSchema, type CreatorDraft } from "@/lib/creator/schemas"
import { assertExperienceRuntime, type ExperienceRuntime } from "@/lib/experience/runtime"

export type CompiledExperienceBundle = ExperienceRuntime

const safePaths = new Set([
  "time",
  "company.cash", "company.monthlyRevenue", "company.monthlyExpenses", "company.customers", "company.teamSize", "company.valuation", "company.founderEquity", "company.operating",
  "metrics.customerTrust", "metrics.teamMorale", "metrics.investorConfidence", "metrics.founderStress", "metrics.productStability", "metrics.publicReputation",
  "relationships.rohanTrust", "relationships.meeraTrust", "relationships.sarahTrust", "relationships.vikramTrust",
  "hiddenState.rohanResentment", "hiddenState.meeraFlightRisk", "hiddenState.investorDesperation", "hiddenState.founderBurnout", "hiddenState.novaRetailChurnRisk", "hiddenState.teamLoyalty", "hiddenState.technicalDebt", "hiddenState.relationshipTension",
])

export function validateDraftEffects(draftInput: CreatorDraft): void {
  const draft = CreatorDraftSchema.parse(draftInput)
  for (const decision of draft.decisions) {
    for (const action of decision.possibleActions) {
      for (const effect of action.effects) {
        if ((effect.type === "increment" || effect.type === "set") && !safePaths.has(effect.path)) {
          throw new Error(`Unknown state path: ${effect.path}`)
        }
        if (effect.type === "increment" && Math.abs(effect.value) > 100_000_000) {
          throw new Error(`Effect is outside the allowed range: ${effect.path}`)
        }
      }
    }
  }
}

export function validateDraftReferences(draftInput: CreatorDraft): void {
  const draft = CreatorDraftSchema.parse(draftInput)
  const playableDecisionIds = new Set(draft.decisions.filter((decision) => decision.confirmed).map((decision) => decision.id))
  const characterIds = new Set(draft.characters.map((character) => character.id))

  for (const asset of draft.environmentAssets) {
    if (asset.relatedDecisionId && !playableDecisionIds.has(asset.relatedDecisionId)) {
      throw new Error(`Environment asset ${asset.id} references ${asset.relatedDecisionId}: unknown decision`)
    }
    const characterId = asset.type === "message" ? asset.draftContent.characterId : undefined
    if (typeof characterId === "string" && characterId && !characterIds.has(characterId)) {
      throw new Error(`Message ${asset.id} references ${characterId}: unknown character`)
    }
  }

  for (const chapter of draft.chapters) {
    if (!playableDecisionIds.has(chapter.decisionId)) {
      throw new Error(`Chapter ${chapter.id} references ${chapter.decisionId}: unknown decision`)
    }
  }
}

function numberMetric(draft: CreatorDraft, id: string, fallback: number): number {
  const value = draft.worldMetrics.find((metric) => metric.id === id)?.initialValue
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function worldState(draft: CreatorDraft): WorldState {
  const emails = Object.fromEntries(draft.environmentAssets.filter((asset) => asset.type === "email").map((asset, index) => [asset.id, {
    id: asset.id,
    senderName: String(asset.draftContent.senderName ?? "LifeShift contact"),
    subject: String(asset.draftContent.subject ?? "A decision needs your attention"),
    body: String(asset.draftContent.body ?? "Review the information before deciding."),
    receivedAt: Date.now() + index,
    read: false,
    relatedEventId: asset.relatedDecisionId,
  }]))
  const documents = Object.fromEntries(draft.environmentAssets.filter((asset) => asset.type === "document").map((asset) => [asset.id, {
    id: asset.id,
    title: String(asset.draftContent.title ?? "Story document"),
    type: "note" as const,
    content: { text: String(asset.draftContent.body ?? "No additional content supplied."), metadata: { provenance: draft.provenance } },
    opened: false,
  }]))
  const calendar = Object.fromEntries(draft.environmentAssets.filter((asset) => asset.type === "calendar").map((asset) => [asset.id, {
    id: asset.id,
    title: String(asset.draftContent.title ?? "Decision deadline"),
    startTime: numberMetric(draft, "decision-time", Number(asset.draftContent.dayOffset ?? 3) * 1440 + Number(asset.draftContent.time ?? 1020)),
    durationMinutes: 30,
    status: "scheduled" as const,
    relatedEventId: asset.relatedDecisionId,
  }]))

  return {
    day: 1,
    time: 9 * 60,
    company: { cash: numberMetric(draft, "cash", 100_000), monthlyRevenue: numberMetric(draft, "revenue", 50_000), monthlyExpenses: 35_000, customers: /startup/i.test(draft.rawStory) ? 11 : 1, teamSize: Math.max(1, draft.characters.length), founderEquity: 100, operating: true },
    metrics: { customerTrust: 60, teamMorale: 65, investorConfidence: numberMetric(draft, "career-security", 60), founderStress: numberMetric(draft, "stress", 55), productStability: 65, publicReputation: 60 },
    relationships: { rohanTrust: 75, meeraTrust: numberMetric(draft, "cofounder-trust", 70), sarahTrust: numberMetric(draft, "family-trust", 70), vikramTrust: 60 },
    hiddenState: { rohanResentment: 15, meeraFlightRisk: 20, investorDesperation: 30, founderBurnout: 40, novaRetailChurnRisk: 20, teamLoyalty: 70, technicalDebt: 35, relationshipTension: 30 },
    flags: { generatedExperience: true, provenance: draft.provenance },
    inventory: {},
    unlockedInformation: [],
    completedEvents: [],
    pendingConsequences: [],
    emails,
    calendar,
    documents,
    notifications: {},
    tasks: {},
  }
}

function experienceStoryType(draft: CreatorDraft): StoryType {
  if (draft.provenance === "verified") return "Verified Story"
  if (draft.provenance === "documented") return "Documented Experience"
  if (draft.provenance === "fictional") return "LifeShift Original"
  return "Inspired Scenario"
}

function modulesFor(draft: CreatorDraft): PlayerModule[] {
  const modules = new Set<PlayerModule>(["home"])
  for (const asset of draft.environmentAssets) {
    if (asset.type === "message") modules.add("messages")
    if (asset.type === "email") modules.add("email")
    if (asset.type === "document") modules.add("files")
    if (asset.type === "calendar") modules.add("calendar")
    if (asset.type === "finance") modules.add("finance")
  }
  modules.add("messages")
  modules.add("finance")
  return [...modules]
}

export function compileExperienceDraft(draftInput: CreatorDraft): CompiledExperienceBundle {
  const draft = CreatorDraftSchema.parse(structuredClone(draftInput))
  validateDraftEffects(draft)
  validateDraftReferences(draft)
  const decisions = draft.decisions.filter((decision) => decision.confirmed)
  if (decisions.length < 2) throw new Error("A playable experience needs at least two confirmed decisions")
  const initialState = worldState(draft)
  const events = Object.fromEntries(decisions.map((decision) => [decision.id, {
    id: decision.id,
    anchorId: decision.id,
    title: decision.title,
    description: decision.situation,
    type: "decision" as const,
    decision: {
      id: decision.id,
      prompt: decision.title,
      description: `${decision.situation} ${decision.whyItMatters}`,
      allowFreeText: true,
      metadata: { source: decision.canonicalPath ? "creator_and_ai" : "ai_inferred", confidence: decision.confidence },
      options: decision.possibleActions.map((action) => ({
        id: action.id,
        label: action.label,
        description: action.description,
        intent: action.intent,
        effects: action.effects as StateEffect[],
        immediateConsequence: { id: `${action.id}-consequence`, eyebrow: "Your choice changed the story", title: action.consequence.title, narrative: action.consequence.narrative, notes: action.consequence.notes },
        tags: (action.intent === "accept" ? { riskTolerance: 3 } : action.intent === "support" ? { peopleFirst: 3 } : action.intent === "negotiate" ? { longTermThinking: 3 } : { financialCaution: 2 }) as Record<string, number>,
        timeCostMinutes: 30,
      })),
    },
  }]))
  const anchors = decisions.map((decision, index) => ({
    id: decision.id,
    title: decision.title,
    order: index + 1,
    variants: [{ id: `${decision.id}-default`, eventId: decision.id, content: { eyebrow: `Chapter ${index + 1}`, title: decision.title, description: decision.situation, signal: decision.pressures.join(" · ") } }],
  }))
  const scenario: SimulationScenario = {
    id: draft.id,
    slug: draft.id,
    version: draft.schemaVersion,
    firstAnchorId: anchors[0].id,
    firstEventId: anchors[0].variants[0].eventId,
    initialState,
    anchors,
    events,
    conditionalEvents: [],
    endings: [
      { id: "security-protected", label: "Security Protected", title: "You protected the stable path", description: "Your choices reduced immediate uncertainty, with opportunity costs that remain visible.", conditions: { path: "flags.jobAccepted", operator: "eq", value: true }, priority: 80 },
      { id: "ownership-chosen", label: "Ownership Chosen", title: "You chose the uncertain path", description: "Commitment increased, alongside the pressure of carrying more risk personally.", conditions: { path: "flags.startupChosen", operator: "eq", value: true }, priority: 70 },
      { id: "reflective-ending", label: "A Deliberate Choice", title: "The decision changed what comes next", description: "There was no consequence-free path. Your choices reveal what you protected under pressure.", conditions: { all: [] }, priority: 0 },
    ],
  }

  const messages: Message[] = draft.environmentAssets.filter((asset) => asset.type === "message").map((asset, index) => {
    const characterId = String(asset.draftContent.characterId ?? draft.characters[Math.min(index + 1, draft.characters.length - 1)]?.id ?? "meera")
    const sender = draft.characters.find((character) => character.id === characterId)?.name ?? "Story contact"
    return { id: asset.id, characterId, sender, body: String(asset.draftContent.body ?? "There is something important we should discuss."), time: "Now", unread: true }
  })
  const protagonist = draft.characters[0]
  const experience: Experience = {
    id: draft.id,
    slug: draft.id,
    title: draft.title,
    description: draft.normalized.summary,
    category: "Life Decision",
    duration: Math.max(10, decisions.length * 5),
    players: "Creator preview",
    storyType: experienceStoryType(draft),
    playable: true,
    accent: "cyan",
    initials: draft.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase(),
    featuredLine: decisions[0].situation,
    difficulty: "Creator preview",
    protagonist: { name: protagonist?.name ?? "You", age: 22, location: draft.privacy.changeLocations ? "Location changed" : "Not specified", role: protagonist?.role ?? "Protagonist", day: 1 },
    whatYouWillFace: decisions.map((decision) => decision.title),
    modules: modulesFor(draft),
    initialState: { cash: initialState.company.cash, runway: Math.max(0, Math.floor(initialState.company.cash / Math.max(1, initialState.company.monthlyExpenses))), revenue: initialState.company.monthlyRevenue, teamSize: initialState.company.teamSize, customers: initialState.company.customers, customerTrust: initialState.metrics.customerTrust, teamMorale: initialState.metrics.teamMorale, stress: initialState.metrics.founderStress, investorConfidence: initialState.metrics.investorConfidence, founderEquity: initialState.company.founderEquity, cofounderTrust: initialState.relationships.meeraTrust },
    characters: draft.characters.filter((character) => character.relationshipToProtagonist !== "Self").map((character, index) => ({ id: character.id, name: character.name, initials: character.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(), role: character.role, personality: character.personality, relationship: character.relationshipToProtagonist, tone: (["violet", "amber", "rose", "cyan"] as const)[index % 4] })),
    messages,
    emails: Object.values(initialState.emails).map((email) => ({ id: email.id, sender: email.senderName, subject: email.subject, preview: email.body.slice(0, 100), body: [email.body], time: "Now", unread: !email.read, urgent: true })),
    team: [],
    customers: [],
    calendar: Object.values(initialState.calendar).map((event) => ({ id: event.id, day: `Day ${Math.floor(event.startTime / 1440) + 1}`, time: `${Math.floor((event.startTime % 1440) / 60)}:00`, title: event.title, kind: "team" as const })),
    chapters: decisions.map((decision, index) => ({ id: decision.id, title: decision.title, description: decision.situation, eventTitle: decision.title, eventBody: decision.whyItMatters, urgency: index === decisions.length - 1 ? "urgent" : "high", investigate: modulesFor(draft).filter((module) => module !== "home"), decision: { id: decision.id, prompt: decision.title, helper: decision.whyItMatters, allowFreeText: true, suggestions: decision.possibleActions.map((action) => ({ id: action.id, label: action.label, description: action.description, intent: action.intent, outcome: { eyebrow: "Your choice", title: action.consequence.title, narrative: action.consequence.narrative, stateChanges: {}, notes: action.consequence.notes ?? [] } })) } })),
    originalTimeline: decisions.filter((decision) => decision.canonicalPath).map((decision) => ({ chapterId: decision.id, title: decision.title, choice: decision.canonicalPath!.actualDecision, why: decision.canonicalPath!.reasoning ?? "Reason not provided by the creator.", outcome: decision.canonicalPath!.immediateOutcome ?? decision.canonicalPath!.laterOutcome ?? "Original outcome not provided." })),
    endings: [{ id: "survival", label: "A Deliberate Choice", title: "The decision changed what comes next", description: "Your choices reveal what you protected under pressure." }],
  }
  return assertExperienceRuntime({ schemaVersion: 1, experience, scenario })
}

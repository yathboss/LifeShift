import { CreatorDraftSchema, StorySubmissionSchema, type CreatorDraft, type StorySubmission } from "@/lib/creator/schemas"
import { enhanceCreatorDraftWithProvider } from "@/lib/creator/provider-pipeline"
import type { AIProvider } from "@/types/ai"

export const DEMO_STORY = `A 22-year-old final-year student received a ₹35 LPA software engineering offer. At the same time, their startup had 11 paying customers, earned ₹70,000 per month, had two co-founders, and gave the founder almost no personal income. Their family wanted financial stability. One co-founder said they might leave if the protagonist took the job. The offer expired in three days. The protagonist eventually rejected the job and continued building the startup.`

type SubmissionInput = Partial<Omit<StorySubmission, "id" | "createdAt" | "rawStory">> & { rawStory: string }
type RegenerationTarget = { kind: "decision" | "character" | "chapter" | "environment"; id: string; instruction?: string }

function id(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

function provenanceFor(storyType: StorySubmission["storyType"]): StorySubmission["provenance"] {
  if (storyType === "my_real_story" || storyType === "someone_elses_story") return "creator_claimed_real"
  if (storyType === "fictional_scenario") return "fictional"
  return "inspired"
}

export function createStorySubmission(input: SubmissionInput): StorySubmission {
  const storyType = input.storyType ?? "inspired_scenario"
  return StorySubmissionSchema.parse({
    id: id("submission"),
    rawStory: input.rawStory,
    mode: input.mode ?? "free",
    guidedAnswers: input.guidedAnswers,
    title: input.title,
    category: input.category ?? "Life Decision",
    approximateYear: input.approximateYear,
    location: input.location,
    storyType,
    submitterIsSubject: input.submitterIsSubject ?? storyType === "my_real_story",
    provenance: input.provenance ?? provenanceFor(storyType),
    sourceUrl: input.sourceUrl,
    privacy: input.privacy ?? {
      useRealNames: false,
      anonymizePeople: true,
      changeCompanyNames: true,
      changeLocations: false,
      keepPrivate: true,
    },
    createdAt: new Date().toISOString(),
  })
}

function titleFor(submission: StorySubmission): string {
  if (submission.title?.trim()) return submission.title.trim()
  if (/35\s*lpa|job offer/i.test(submission.rawStory)) return "The ₹35 LPA Decision"
  const first = submission.rawStory.split(/[.!?]/)[0]?.trim() ?? "A Life Decision"
  return first.length <= 72 ? first : `${first.slice(0, 69)}…`
}

function hasKnownOutcome(story: string): boolean {
  return /\b(eventually|ultimately|in the end|i chose|i decided|rejected|accepted|moved|stayed)\b/i.test(story)
}

function sensitiveFlags(story: string): string[] {
  const checks: Array<[RegExp, string]> = [
    [/\b(suicide|self[- ]harm)\b/i, "self-harm"],
    [/\b(assault|abuse|trauma)\b/i, "trauma-or-abuse"],
    [/\b(cancer|terminal|diagnosis)\b/i, "medical"],
    [/\b(murder|death|died)\b/i, "death"],
  ]
  return checks.filter(([pattern]) => pattern.test(story)).map(([, label]) => label)
}

function buildDraft(submission: StorySubmission): CreatorDraft {
  const now = new Date().toISOString()
  const isJobStory = /job|offer|startup|co-?founder|lpa/i.test(submission.rawStory)
  const protagonist = submission.privacy.anonymizePeople ? "Aarav" : "The protagonist"
  const characters = isJobStory
    ? [
        { id: "rohan", name: protagonist, role: "Protagonist", relationshipToProtagonist: "Self", personality: ["ambitious", "thoughtful"], goals: ["Make a sustainable decision"], concerns: ["Regret", "financial stability"], communicationStyle: "Reflective and direct", knowledge: ["The full job offer", "Startup finances", "Family pressure"], source: "ai_inferred" as const },
        { id: "meera", name: "Karan", role: "Co-Founder", relationshipToProtagonist: "Co-founder", personality: ["committed", "direct"], goals: ["Keep the startup alive"], concerns: ["The protagonist may leave"], communicationStyle: "Direct and emotional", knowledge: ["Startup revenue", "Customer growth", "The job decision"], source: "ai_inferred" as const },
        { id: "sarah", name: "Maya", role: "Mother", relationshipToProtagonist: "Family", personality: ["protective", "practical"], goals: ["Protect long-term security"], concerns: ["Financial risk"], communicationStyle: "Warm but persistent", knowledge: ["The job offer exists", "The startup is risky"], source: "ai_inferred" as const },
        { id: "vikram", name: "Neha", role: "Recruiter", relationshipToProtagonist: "Company representative", personality: ["professional", "clear"], goals: ["Close the offer"], concerns: ["The deadline"], communicationStyle: "Concise and formal", knowledge: ["Offer terms", "Acceptance deadline"], source: "ai_inferred" as const },
      ]
    : [
        { id: "rohan", name: protagonist, role: "Protagonist", relationshipToProtagonist: "Self", personality: ["thoughtful"], goals: ["Choose deliberately"], concerns: ["Long-term consequences"], communicationStyle: "Reflective", knowledge: ["The full situation"], source: "ai_inferred" as const },
        { id: "meera", name: "Sam", role: "Trusted person", relationshipToProtagonist: "Advisor", personality: ["supportive", "honest"], goals: ["Help clarify the trade-off"], concerns: ["Avoiding a rushed choice"], communicationStyle: "Calm and direct", knowledge: ["The decision exists", "The stated pressures"], source: "ai_inferred" as const },
      ]

  const timeline = isJobStory
    ? [
        ["offer", "Job offer received", "A high-paying software role arrives with a three-day deadline.", "critical"],
        ["family", "Family asks for stability", "The family argues that the offer creates rare financial security.", "high"],
        ["cofounder", "Co-founder raises the stakes", "A co-founder says taking the job may end their involvement.", "critical"],
        ["deadline", "The deadline arrives", "The competing futures can no longer be postponed.", "critical"],
        ["outcome", "The startup path continues", "The protagonist rejects the offer and continues the startup.", "high"],
      ]
    : [
        ["context", "The situation takes shape", submission.rawStory.split(/[.!?]/)[0] ?? submission.rawStory, "high"],
        ["pressure", "Other people weigh in", "The people involved bring different priorities and concerns.", "high"],
        ["options", "The trade-off becomes clear", "Several plausible paths remain, each with a cost.", "critical"],
        ["deadline", "A decision is required", "Waiting is no longer neutral.", "critical"],
      ]

  const makeAction = (decisionId: string, actionId: string, label: string, intent: "accept" | "reject" | "negotiate" | "delay" | "support", effects: CreatorDraft["decisions"][number]["possibleActions"][number]["effects"], narrative: string) => ({
    id: `${decisionId}-${actionId}`,
    label,
    description: "A plausible path with a real trade-off.",
    intent,
    effects,
    consequence: { title: label, narrative, notes: ["Generated alternative — not a claim about what really happened."] },
  })

  const decisionSeeds = isJobStory
    ? [
        { id: "tell-family", title: "Tell the family", situation: "The job offer is real, but the startup path is still uncertain.", pressure: "Family stability", actions: [
          makeAction("tell-family", "open", "Share the full picture now", "support", [{ type: "increment", path: "relationships.sarahTrust", value: 8 }, { type: "increment", path: "metrics.founderStress", value: 4 }], "Honesty builds trust while making the disagreement immediate."),
          makeAction("tell-family", "wait", "Wait until the numbers are clearer", "delay", [{ type: "increment", path: "relationships.sarahTrust", value: -7 }, { type: "increment", path: "metrics.founderStress", value: -3 }], "The conversation is quieter today, but the secrecy creates a future cost."),
        ] },
        { id: "cofounder-response", title: "Answer the co-founder", situation: "Karan fears the company will be abandoned if you accept the role.", pressure: "Co-founder trust", actions: [
          makeAction("cofounder-response", "commit", "Commit fully to the startup", "accept", [{ type: "increment", path: "relationships.meeraTrust", value: 12 }, { type: "increment", path: "metrics.founderStress", value: 8 }, { type: "increment", path: "metrics.investorConfidence", value: 4 }], "The co-founder feels chosen, while the personal risk becomes sharper."),
          makeAction("cofounder-response", "plan", "Propose a transition plan", "negotiate", [{ type: "increment", path: "relationships.meeraTrust", value: 4 }, { type: "increment", path: "metrics.teamMorale", value: 5 }, { type: "increment", path: "metrics.founderStress", value: -2 }], "A concrete plan reduces panic without pretending the conflict is solved."),
        ] },
        { id: "ask-time", title: "Ask for more time", situation: "The offer expires before every uncertainty can be resolved.", pressure: "72-hour deadline", actions: [
          makeAction("ask-time", "extend", "Request a one-week extension", "negotiate", [{ type: "increment", path: "metrics.publicReputation", value: -2 }, { type: "increment", path: "metrics.founderStress", value: -8 }], "The recruiter considers an extension; asking buys clarity but signals hesitation."),
          makeAction("ask-time", "decide", "Keep the original deadline", "reject", [{ type: "increment", path: "metrics.founderStress", value: 7 }, { type: "increment", path: "metrics.publicReputation", value: 3 }], "The deadline stays intact, preserving certainty while increasing pressure."),
        ] },
        { id: "final-choice", title: "Choose a path", situation: "The job provides security; the startup provides ownership and uncertainty.", pressure: "Competing futures", actions: [
          makeAction("final-choice", "job", "Accept the job offer", "accept", [{ type: "increment", path: "company.cash", value: 250000 }, { type: "increment", path: "relationships.meeraTrust", value: -20 }, { type: "increment", path: "metrics.founderStress", value: -15 }, { type: "flag", key: "jobAccepted", value: true }], "Financial uncertainty falls, and the startup relationship absorbs the cost."),
          makeAction("final-choice", "startup", "Reject the offer and build", "reject", [{ type: "increment", path: "relationships.meeraTrust", value: 15 }, { type: "increment", path: "metrics.founderStress", value: 16 }, { type: "increment", path: "metrics.investorConfidence", value: 8 }, { type: "flag", key: "startupChosen", value: true }], "The startup keeps its founder, while financial uncertainty remains personal."),
          makeAction("final-choice", "hybrid", "Negotiate a delayed joining date", "negotiate", [{ type: "increment", path: "relationships.meeraTrust", value: -3 }, { type: "increment", path: "metrics.founderStress", value: 6 }, { type: "increment", path: "metrics.publicReputation", value: 2 }], "A hybrid path preserves options but asks everyone to tolerate ambiguity."),
        ] },
      ]
    : [
        { id: "seek-context", title: "Seek more context", situation: "Important information is still incomplete.", pressure: "Uncertainty", actions: [
          makeAction("seek-context", "ask", "Ask the people involved directly", "investigate" as "support", [{ type: "unlock", target: "direct-context" }, { type: "increment", path: "metrics.publicReputation", value: 4 }], "A direct conversation reveals more context and makes your interest visible."),
          makeAction("seek-context", "reflect", "Reflect privately first", "delay", [{ type: "increment", path: "metrics.founderStress", value: -4 }, { type: "increment", path: "relationships.meeraTrust", value: -2 }], "Private reflection creates clarity, while others remain unsure where you stand."),
        ] },
        { id: "final-choice", title: "Make the decision", situation: "The available paths protect different values.", pressure: "Long-term consequences", actions: [
          makeAction("final-choice", "change", "Take the new path", "accept", [{ type: "increment", path: "metrics.founderStress", value: 8 }, { type: "increment", path: "metrics.publicReputation", value: 5 }], "Change creates momentum and introduces new uncertainty."),
          makeAction("final-choice", "stay", "Protect the current path", "reject", [{ type: "increment", path: "metrics.founderStress", value: -5 }, { type: "increment", path: "metrics.investorConfidence", value: -3 }], "Continuity reduces immediate pressure while leaving the alternative behind."),
        ] },
      ]

  const decisions: CreatorDraft["decisions"] = decisionSeeds.map((seed, index) => ({
    id: seed.id,
    title: seed.title,
    situation: seed.situation,
    whyItMatters: "The choice changes resources, relationships, or future options.",
    availableInformation: [timeline[Math.min(index, timeline.length - 1)][1], "The stated concerns of the people involved"],
    unknownInformation: ["How each alternative would unfold"],
    pressures: [seed.pressure],
    constraints: [isJobStory ? "The offer expires in three days" : "Not every outcome is knowable"],
    possibleActions: seed.actions,
    ...(hasKnownOutcome(submission.rawStory) && seed.id === "final-choice" ? { canonicalPath: { actualDecision: isJobStory ? "Rejected the offer and continued the startup" : "Decision described by the creator", creatorConfirmed: false } } : {}),
    playabilityScore: 82 + index,
    importanceScore: 80 + index * 3,
    confidence: isJobStory ? 0.9 : 0.65,
    confirmed: true,
    revision: 0,
  }))

  const flags = sensitiveFlags(submission.rawStory)
  const draft: CreatorDraft = {
    schemaVersion: 1,
    id: id("draft"),
    submissionId: submission.id,
    title: titleFor(submission),
    status: "review",
    storyType: submission.storyType,
    provenance: submission.provenance,
    privacy: submission.privacy,
    rawStory: submission.rawStory,
    normalized: {
      summary: submission.rawStory.replace(/\s+/g, " ").trim(),
      language: "en",
      ambiguities: isJobStory ? [] : ["Some people, dates, and outcomes were not specified."],
      missingCriticalDetails: hasKnownOutcome(submission.rawStory) ? [] : ["The real-world outcome was not provided."],
    },
    facts: [
      { id: "raw-summary", value: submission.rawStory, source: "creator", confidence: 1 },
      { id: "theme", value: isJobStory ? "Security versus ownership" : "A meaningful life decision under uncertainty", source: "ai_inferred", confidence: isJobStory ? 0.92 : 0.62 },
    ],
    timeline: timeline.map(([eventId, eventTitle, description, importance], index) => ({ id: String(eventId), order: index, title: String(eventTitle), description: String(description), participants: characters.slice(0, Math.min(characters.length, index + 2)).map((character) => character.id), importance: importance as "high" | "critical", sourceEvidence: index === 0 ? [submission.rawStory.slice(0, 180)] : undefined, confirmed: index === 0 })),
    characters,
    decisions,
    worldMetrics: [
      { id: "cash", label: "Savings", type: "currency", initialValue: isJobStory ? 240000 : 100000, visibility: "visible", min: 0, description: "Personal financial buffer represented in the shared runtime." },
      { id: "revenue", label: isJobStory ? "Startup MRR" : "Available resources", type: "currency", initialValue: isJobStory ? 70000 : 50000, visibility: "visible", min: 0, description: "Resources available at the start." },
      { id: "cofounder-trust", label: isJobStory ? "Co-Founder Trust" : "Trusted Person", type: "percentage", initialValue: 81, visibility: "visible", min: 0, max: 100, description: "Relationship strength." },
      { id: "family-trust", label: isJobStory ? "Family Trust" : "Support Network", type: "percentage", initialValue: 72, visibility: "visible", min: 0, max: 100, description: "Trust with the support network." },
      { id: "stress", label: "Stress", type: "percentage", initialValue: 64, visibility: "visible", min: 0, max: 100, description: "Pressure experienced by the protagonist." },
      { id: "career-security", label: "Career Security", type: "percentage", initialValue: isJobStory ? 90 : 60, visibility: "hidden", min: 0, max: 100, description: "Confidence in the stable path." },
    ],
    environmentAssets: isJobStory ? [
      { id: "job-offer-email", type: "email", purpose: "Present the job offer", draftContent: { senderName: "Neha Kapoor", subject: "Software Engineer offer — response required", body: "We are pleased to offer you a ₹35 LPA role. Please respond within three days." }, relatedDecisionId: "final-choice" },
      { id: "mother-message", type: "message", purpose: "Reveal family pressure", draftContent: { characterId: "sarah", body: "This offer could give you stability. Please don't decide without thinking about the risk." }, relatedDecisionId: "tell-family" },
      { id: "cofounder-message", type: "message", purpose: "Reveal co-founder stakes", draftContent: { characterId: "meera", body: "If you take the job, I need to know whether there is still a company to build." }, relatedDecisionId: "cofounder-response" },
      { id: "offer-letter", type: "document", purpose: "Make terms inspectable", draftContent: { title: "Employment offer letter", body: "Annual compensation: ₹35 LPA. Acceptance deadline: three days." }, relatedDecisionId: "final-choice" },
      { id: "offer-deadline", type: "calendar", purpose: "Make the deadline visible", draftContent: { title: "Job offer response due", dayOffset: 3, time: 1020 }, relatedDecisionId: "final-choice" },
    ] : [
      { id: "context-message", type: "message", purpose: "Introduce another perspective", draftContent: { characterId: "meera", body: "I know both paths matter. What information would make this decision clearer?" }, relatedDecisionId: "seek-context" },
      { id: "decision-notes", type: "document", purpose: "Keep known facts separate from unknowns", draftContent: { title: "Decision notes", body: submission.rawStory.slice(0, 500) }, relatedDecisionId: "final-choice" },
      { id: "decision-date", type: "calendar", purpose: "Create a review moment", draftContent: { title: "Decision review", dayOffset: 7, time: 1020 }, relatedDecisionId: "final-choice" },
      { id: "context-email", type: "email", purpose: "Provide a written information source", draftContent: { senderName: "Sam", subject: "A few things to consider", body: "Write down what each path protects, what it risks, and what remains unknown." }, relatedDecisionId: "seek-context" },
    ],
    chapters: decisions.map((decision, index) => ({ id: `chapter-${decision.id}`, order: index + 1, title: decision.title, description: decision.situation, decisionId: decision.id })),
    pipeline: { normalization: "complete", parsing: "complete", decisions: "complete", scenario: "complete", compilation: "complete" },
    moderation: { status: flags.length ? "requires_sensitive_review" : "clear", flags },
    playabilityScore: Math.round(decisions.reduce((sum, decision) => sum + decision.playabilityScore, 0) / decisions.length),
    sourceUrl: submission.sourceUrl,
    createdAt: now,
    updatedAt: now,
  }
  return CreatorDraftSchema.parse(draft)
}

export async function generateCreatorDraft(
  submissionInput: StorySubmission,
  options: { provider?: AIProvider } = {},
): Promise<CreatorDraft> {
  const submission = StorySubmissionSchema.parse(submissionInput)
  const draft = buildDraft(submission)
  return options.provider ? enhanceCreatorDraftWithProvider(draft, options.provider) : draft
}

export async function regenerateDraftSection(draftInput: CreatorDraft, target: RegenerationTarget): Promise<CreatorDraft> {
  const draft = CreatorDraftSchema.parse(structuredClone(draftInput))
  const suffix = target.instruction ? ` · ${target.instruction}` : " · Regenerated"
  if (target.kind === "decision") {
    draft.decisions = draft.decisions.map((decision) => decision.id === target.id ? { ...decision, whyItMatters: `${decision.whyItMatters}${suffix}`, revision: decision.revision + 1 } : decision)
  } else if (target.kind === "character") {
    draft.characters = draft.characters.map((character) => character.id === target.id ? { ...character, communicationStyle: `${character.communicationStyle}${suffix}` } : character)
  } else if (target.kind === "chapter") {
    draft.chapters = draft.chapters.map((chapter) => chapter.id === target.id ? { ...chapter, description: `${chapter.description}${suffix}` } : chapter)
  } else {
    draft.environmentAssets = draft.environmentAssets.map((asset) => asset.id === target.id ? { ...asset, purpose: `${asset.purpose}${suffix}` } : asset)
  }
  draft.updatedAt = new Date().toISOString()
  return CreatorDraftSchema.parse(draft)
}

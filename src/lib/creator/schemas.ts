import { z } from "zod"

export const storyTypes = ["my_real_story", "someone_elses_story", "inspired_scenario", "fictional_scenario"] as const
export const provenanceTypes = ["creator_claimed_real", "documented", "inspired", "fictional", "verified"] as const
export const experienceStatuses = ["draft", "processing", "review", "ready", "published", "rejected"] as const
export const pipelineStatuses = ["pending", "running", "complete", "failed"] as const

export const PrivacyOptionsSchema = z.object({
  useRealNames: z.boolean(),
  anonymizePeople: z.boolean(),
  changeCompanyNames: z.boolean(),
  changeLocations: z.boolean(),
  keepPrivate: z.boolean(),
})

export const StorySubmissionSchema = z.object({
  id: z.string().min(1),
  rawStory: z.string().min(20).max(30_000),
  mode: z.enum(["free", "guided"]),
  guidedAnswers: z.record(z.string(), z.string()).optional(),
  title: z.string().max(120).optional(),
  category: z.string().max(80).optional(),
  approximateYear: z.string().max(20).optional(),
  location: z.string().max(120).optional(),
  storyType: z.enum(storyTypes),
  submitterIsSubject: z.boolean(),
  provenance: z.enum(provenanceTypes),
  sourceUrl: z.url().optional(),
  privacy: PrivacyOptionsSchema,
  createdAt: z.string(),
})

export const DraftFactSchema = z.object({
  id: z.string().optional(),
  value: z.string(),
  source: z.enum(["creator", "ai_inferred", "creator_confirmed"]),
  confidence: z.number().min(0).max(1).optional(),
})

export const NormalizedStorySchema = z.object({
  summary: z.string().min(1),
  language: z.string().min(2),
  ambiguities: z.array(z.string()),
  missingCriticalDetails: z.array(z.string()),
})

export const TimelineEventSchema = z.object({
  id: z.string(),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  description: z.string().min(1),
  approximateDate: z.string().optional(),
  participants: z.array(z.string()),
  importance: z.enum(["low", "medium", "high", "critical"]),
  sourceEvidence: z.array(z.string()).optional(),
  confirmed: z.boolean(),
})

export const GeneratedCharacterSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  role: z.string().min(1),
  personality: z.array(z.string()),
  goals: z.array(z.string()),
  concerns: z.array(z.string()),
  communicationStyle: z.string(),
  relationshipToProtagonist: z.string(),
  knowledge: z.array(z.string()),
  source: z.enum(["creator", "ai_inferred", "creator_confirmed"]),
})

export const DraftEffectSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("increment"), path: z.string(), value: z.number().min(-100_000_000).max(100_000_000) }),
  z.object({ type: z.literal("set"), path: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }),
  z.object({ type: z.literal("unlock"), target: z.string() }),
  z.object({ type: z.literal("flag"), key: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }),
])

export const ActionDraftSchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  description: z.string(),
  intent: z.enum(["accept", "reject", "negotiate", "delay", "investigate", "delegate", "support"]),
  effects: z.array(DraftEffectSchema).min(1),
  consequence: z.object({ title: z.string(), narrative: z.string(), notes: z.array(z.string()).optional() }),
})

export const CanonicalPathDraftSchema = z.object({
  actualDecision: z.string(),
  reasoning: z.string().optional(),
  immediateOutcome: z.string().optional(),
  laterOutcome: z.string().optional(),
  creatorConfirmed: z.boolean(),
})

export const DecisionCandidateSchema = z.object({
  id: z.string(),
  title: z.string(),
  situation: z.string(),
  whyItMatters: z.string(),
  availableInformation: z.array(z.string()),
  unknownInformation: z.array(z.string()),
  pressures: z.array(z.string()),
  constraints: z.array(z.string()),
  possibleActions: z.array(ActionDraftSchema).min(2),
  canonicalPath: CanonicalPathDraftSchema.optional(),
  playabilityScore: z.number().min(0).max(100),
  importanceScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  confirmed: z.boolean(),
  revision: z.number().int().nonnegative(),
})

export const WorldMetricDraftSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(["number", "percentage", "currency", "qualitative"]),
  initialValue: z.union([z.number(), z.string()]),
  visibility: z.enum(["visible", "hidden"]),
  min: z.number().optional(),
  max: z.number().optional(),
  description: z.string(),
})

export const EnvironmentAssetSchema = z.object({
  id: z.string(),
  type: z.enum(["message", "email", "document", "calendar", "notification", "finance", "news", "task"]),
  purpose: z.string(),
  draftContent: z.record(z.string(), z.unknown()),
  relatedDecisionId: z.string().optional(),
})

export const ChapterDraftSchema = z.object({
  id: z.string(),
  order: z.number().int().positive(),
  title: z.string(),
  description: z.string(),
  decisionId: z.string(),
})

export const PipelineStateSchema = z.object({
  normalization: z.enum(pipelineStatuses),
  parsing: z.enum(pipelineStatuses),
  decisions: z.enum(pipelineStatuses),
  scenario: z.enum(pipelineStatuses),
  compilation: z.enum(pipelineStatuses),
})

export const ModerationSchema = z.object({
  status: z.enum(["clear", "pending_review", "requires_sensitive_review", "blocked"]),
  flags: z.array(z.string()),
})

export const CreatorDraftSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  submissionId: z.string(),
  title: z.string(),
  status: z.enum(experienceStatuses),
  storyType: z.enum(storyTypes),
  provenance: z.enum(provenanceTypes),
  privacy: PrivacyOptionsSchema,
  rawStory: z.string(),
  normalized: NormalizedStorySchema,
  facts: z.array(DraftFactSchema),
  timeline: z.array(TimelineEventSchema),
  characters: z.array(GeneratedCharacterSchema),
  decisions: z.array(DecisionCandidateSchema),
  worldMetrics: z.array(WorldMetricDraftSchema),
  environmentAssets: z.array(EnvironmentAssetSchema),
  chapters: z.array(ChapterDraftSchema),
  pipeline: PipelineStateSchema,
  moderation: ModerationSchema,
  playabilityScore: z.number().min(0).max(100),
  sourceUrl: z.url().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type StorySubmission = z.infer<typeof StorySubmissionSchema>
export type CreatorDraft = z.infer<typeof CreatorDraftSchema>
export type DecisionCandidate = z.infer<typeof DecisionCandidateSchema>
export type GeneratedCharacter = z.infer<typeof GeneratedCharacterSchema>
export type WorldMetricDraft = z.infer<typeof WorldMetricDraftSchema>
export type EnvironmentAsset = z.infer<typeof EnvironmentAssetSchema>
export type ExperienceStatus = z.infer<typeof CreatorDraftSchema>["status"]


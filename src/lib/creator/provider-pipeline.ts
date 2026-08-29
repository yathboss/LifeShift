import { z } from "zod"
import { normalizeStoryPrompt } from "@/lib/ai/prompts/creator/normalize-story"
import { parseStoryPrompt } from "@/lib/ai/prompts/creator/parse-story"
import { detectDecisionsPrompt } from "@/lib/ai/prompts/creator/detect-decisions"
import { generateScenarioPrompt } from "@/lib/ai/prompts/creator/generate-scenario"
import { validateDraftEffects } from "@/lib/creator/compiler"
import {
  ChapterDraftSchema,
  CreatorDraftSchema,
  DecisionCandidateSchema,
  EnvironmentAssetSchema,
  GeneratedCharacterSchema,
  NormalizedStorySchema,
  TimelineEventSchema,
  WorldMetricDraftSchema,
  type CreatorDraft,
} from "@/lib/creator/schemas"
import type { AIProvider } from "@/types/ai"

const ParsedStageSchema = z.object({ timeline: z.array(TimelineEventSchema).min(2), characters: z.array(GeneratedCharacterSchema).min(2) })
const DecisionsStageSchema = z.object({ decisions: z.array(DecisionCandidateSchema).min(2).max(7) })
const ScenarioStageSchema = z.object({
  worldMetrics: z.array(WorldMetricDraftSchema).min(4),
  environmentAssets: z.array(EnvironmentAssetSchema).min(2),
  chapters: z.array(ChapterDraftSchema).min(2).max(4),
})

async function structured<T>(provider: AIProvider, requestType: string, schema: z.ZodType<T>, prompt: { system: string; user: string }, maxOutputTokens: number): Promise<T> {
  const result = await provider.generateStructured({
    requestType,
    modelClass: requestType === "creator_normalize" ? "fast" : "reasoning",
    system: prompt.system,
    user: prompt.user,
    schema,
    jsonSchema: z.toJSONSchema(schema) as Record<string, unknown>,
    maxOutputTokens,
  })
  return result.data
}

export async function enhanceCreatorDraftWithProvider(baseInput: CreatorDraft, provider: AIProvider): Promise<CreatorDraft> {
  if (provider.name === "mock") return baseInput
  let draft = CreatorDraftSchema.parse(structuredClone(baseInput))
  try {
    draft.normalized = await structured(provider, "creator_normalize", NormalizedStorySchema, normalizeStoryPrompt({
      id: draft.submissionId,
      rawStory: draft.rawStory,
      mode: "free",
      storyType: draft.storyType,
      submitterIsSubject: draft.storyType === "my_real_story",
      provenance: draft.provenance,
      privacy: draft.privacy,
      createdAt: draft.createdAt,
    }), 900)
  } catch { /* The validated deterministic stage remains available. */ }
  try {
    const parsed = await structured(provider, "creator_parse", ParsedStageSchema, parseStoryPrompt(draft), 2_600)
    draft = { ...draft, ...parsed }
  } catch { /* Keep persisted partial output. */ }
  try {
    const detected = await structured(provider, "creator_decisions", DecisionsStageSchema, detectDecisionsPrompt(draft), 3_600)
    const candidate = { ...draft, ...detected }
    validateDraftEffects(candidate)
    draft = candidate
  } catch { /* Keep validated deterministic decisions. */ }
  try {
    const scenario = await structured(provider, "creator_scenario", ScenarioStageSchema, generateScenarioPrompt(draft), 3_200)
    draft = { ...draft, ...scenario }
  } catch { /* Keep validated deterministic scenario. */ }
  draft.updatedAt = new Date().toISOString()
  return CreatorDraftSchema.parse(draft)
}

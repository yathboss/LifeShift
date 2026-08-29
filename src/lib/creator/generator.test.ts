import { describe, expect, it } from "vitest"
import {
  DEMO_STORY,
  createStorySubmission,
  generateCreatorDraft,
  regenerateDraftSection,
} from "@/lib/creator/generator"
import { compileExperienceDraft, validateDraftEffects } from "@/lib/creator/compiler"
import { CreatorDraftSchema, StorySubmissionSchema } from "@/lib/creator/schemas"

describe("Phase 5 creator generator", () => {
  it("defaults story submissions to private and anonymized", () => {
    const submission = createStorySubmission({ rawStory: DEMO_STORY })

    expect(StorySubmissionSchema.parse(submission).privacy).toMatchObject({
      anonymizePeople: true,
      changeCompanyNames: true,
      changeLocations: false,
      keepPrivate: true,
      useRealNames: false,
    })
    expect(submission.provenance).toBe("inspired")
  })

  it("turns a normal story into a runtime-validated, reviewable draft", async () => {
    const submission = createStorySubmission({
      rawStory: DEMO_STORY,
      title: "The ₹35 LPA Decision",
      storyType: "inspired_scenario",
    })

    const draft = await generateCreatorDraft(submission)
    const parsed = CreatorDraftSchema.parse(draft)

    expect(Object.values(parsed.pipeline).every((stage) => stage === "complete")).toBe(true)
    expect(parsed.timeline.length).toBeGreaterThanOrEqual(4)
    expect(parsed.characters.length).toBeGreaterThanOrEqual(2)
    expect(parsed.decisions.length).toBeGreaterThanOrEqual(2)
    expect(parsed.worldMetrics.length).toBeGreaterThanOrEqual(4)
    expect(parsed.environmentAssets.some((asset) => asset.type === "email")).toBe(true)
    expect(parsed.environmentAssets.some((asset) => asset.type === "document" || asset.type === "calendar")).toBe(true)
    expect(parsed.status).toBe("review")
    expect(parsed.facts.some((fact) => fact.source === "ai_inferred")).toBe(true)
  })

  it("does not label an omitted real-world outcome as canonical fact", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({
      rawStory: "I had to decide whether to move to another city for a new role. My sister wanted me to stay, and I had one week to answer.",
      storyType: "my_real_story",
    }))

    expect(draft.decisions.every((decision) => decision.canonicalPath === undefined)).toBe(true)
    expect(draft.provenance).toBe("creator_claimed_real")
  })

  it("regenerates one section without replacing creator-confirmed facts", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    draft.facts[0] = { ...draft.facts[0], source: "creator_confirmed" }
    const before = draft.facts[0]

    const regenerated = await regenerateDraftSection(draft, { kind: "decision", id: draft.decisions[0].id, instruction: "Make less dramatic" })

    expect(regenerated.facts[0]).toEqual(before)
    expect(regenerated.decisions[0].revision).toBe(draft.decisions[0].revision + 1)
    expect(regenerated.decisions.slice(1)).toEqual(draft.decisions.slice(1))
  })
})

describe("Experience compiler", () => {
  it("compiles a creator draft into the existing player and engine contracts", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY, title: "The ₹35 LPA Decision" }))
    const bundle = compileExperienceDraft(draft)

    expect(bundle.experience.id).toBe(draft.id)
    expect(bundle.experience.chapters.length).toBeGreaterThanOrEqual(2)
    expect(bundle.scenario.id).toBe(draft.id)
    expect(bundle.scenario.anchors).toHaveLength(draft.decisions.filter((decision) => decision.confirmed).length)
    expect(bundle.scenario.events[bundle.scenario.firstEventId].decision?.options.length).toBeGreaterThanOrEqual(2)
    expect(bundle.scenario.initialState.emails["job-offer-email"]?.subject).toContain("offer")
    expect(Object.keys(bundle.scenario.initialState.documents).length).toBeGreaterThan(0)
    expect(Object.keys(bundle.scenario.initialState.calendar).length).toBeGreaterThan(0)
  })

  it("rejects model-created effect paths that the canonical world cannot apply", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    draft.decisions[0].possibleActions[0].effects.push({
      type: "increment",
      path: "metrics.secretInventedScore",
      value: 999,
    })

    expect(() => validateDraftEffects(draft)).toThrow(/unknown state path/i)
    expect(() => compileExperienceDraft(draft)).toThrow(/unknown state path/i)
  })

  it("rejects environment assets that reference missing decisions", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    draft.environmentAssets[0].relatedDecisionId = "missing-decision"

    expect(() => compileExperienceDraft(draft)).toThrow(/environment asset.*missing-decision.*unknown decision/i)
  })

  it("rejects messages that reference missing characters", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    const message = draft.environmentAssets.find((asset) => asset.type === "message")
    expect(message).toBeDefined()
    message!.draftContent.characterId = "ghost-character"

    expect(() => compileExperienceDraft(draft)).toThrow(/message.*ghost-character.*unknown character/i)
  })

  it("rejects chapters that reference missing decisions", async () => {
    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    draft.chapters[0].decisionId = "missing-decision"

    expect(() => compileExperienceDraft(draft)).toThrow(/chapter.*missing-decision.*unknown decision/i)
  })
})

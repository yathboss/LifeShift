import { describe, expect, it } from "vitest"
import { createStorySubmission, DEMO_STORY, generateCreatorDraft } from "@/lib/creator/generator"
import type { AIProvider, AIResult, StructuredAIRequest } from "@/types/ai"

describe("creator provider pipeline", () => {
  it("reuses the structured AI provider for separated, runtime-validated stages", async () => {
    const baseline = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    const calls: string[] = []
    const provider: AIProvider = {
      name: "live-test",
      async generateStructured<T>(request: StructuredAIRequest<T>): Promise<AIResult<T>> {
        calls.push(request.requestType)
        const candidates: Record<string, unknown> = {
          creator_normalize: { ...baseline.normalized, summary: `${baseline.normalized.summary} Provider reviewed.` },
          creator_parse: { timeline: baseline.timeline, characters: baseline.characters },
          creator_decisions: { decisions: baseline.decisions },
          creator_scenario: { worldMetrics: baseline.worldMetrics, environmentAssets: baseline.environmentAssets, chapters: baseline.chapters },
        }
        return { data: request.schema.parse(candidates[request.requestType]), metrics: { model: "test", latencyMs: 1 } }
      },
      async generateText(): Promise<AIResult<string>> {
        return { data: "unused", metrics: { model: "test", latencyMs: 1 } }
      },
    }

    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }), { provider })

    expect(calls).toEqual(["creator_normalize", "creator_parse", "creator_decisions", "creator_scenario"])
    expect(draft.normalized.summary).toContain("Provider reviewed")
  })

  it("keeps the persisted deterministic output when an individual provider stage fails", async () => {
    const provider: AIProvider = {
      name: "live-test",
      async generateStructured<T>(): Promise<AIResult<T>> { throw new Error("provider unavailable") },
      async generateText(): Promise<AIResult<string>> { throw new Error("provider unavailable") },
    }

    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }), { provider })

    expect(draft.pipeline.compilation).toBe("complete")
    expect(draft.decisions.length).toBeGreaterThanOrEqual(2)
  })
})

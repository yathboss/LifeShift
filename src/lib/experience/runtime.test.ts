import { describe, expect, it } from "vitest"
import { founderExperience } from "@/data/experiences/founder-at-22"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { compileExperienceDraft } from "@/lib/creator/compiler"
import { createStorySubmission, DEMO_STORY, generateCreatorDraft } from "@/lib/creator/generator"
import { isPlaythroughCompatible, recoverExperienceRuntime, validateExperienceRuntime } from "@/lib/experience/runtime"
import { simulationEngine } from "@/lib/simulation/engine-v2"

const founderRuntime = {
  schemaVersion: 1 as const,
  experience: founderExperience,
  scenario: founderScenario,
}

describe("canonical experience runtime", () => {
  it("accepts both the handcrafted hero and generated experience envelopes", async () => {
    expect(validateExperienceRuntime(founderRuntime)).toMatchObject({ success: true })

    const draft = await generateCreatorDraft(createStorySubmission({ rawStory: DEMO_STORY }))
    expect(validateExperienceRuntime(compileExperienceDraft(draft))).toMatchObject({ success: true })
  })

  it("reports dangling anchor event references with a targeted path", () => {
    const corrupt = structuredClone(founderRuntime)
    corrupt.scenario.anchors[0].variants[0].eventId = "missing-event"

    const result = validateExperienceRuntime(corrupt)
    expect(result.success).toBe(false)
    expect(result.issues).toContainEqual(expect.objectContaining({
      path: expect.stringMatching(/scenario\.anchors\[0\]\.variants\[0\]\.eventId/),
      message: expect.stringMatching(/missing-event/),
    }))
  })

  it("rejects an experience whose messages point at a missing character", () => {
    const corrupt = structuredClone(founderRuntime)
    corrupt.experience.messages[0].characterId = "missing-character"

    const result = validateExperienceRuntime(corrupt)
    expect(result.success).toBe(false)
    expect(result.issues).toContainEqual(expect.objectContaining({
      path: "experience.messages[0].characterId",
      message: expect.stringMatching(/missing-character/),
    }))
  })

  it("recovers corrupt persisted runtime metadata to the known-safe hero runtime", () => {
    const corrupt = structuredClone(founderRuntime)
    corrupt.scenario.events = {}

    const recovered = recoverExperienceRuntime(corrupt, founderRuntime)
    expect(recovered).toBe(founderRuntime)
    expect(recovered.scenario.firstEventId).toBe(founderScenario.firstEventId)
  })

  it("refuses to attach a persisted playthrough to missing runtime anchors or events", () => {
    const playthrough = simulationEngine.start(founderScenario)
    expect(isPlaythroughCompatible(founderRuntime, playthrough)).toBe(true)

    playthrough.currentEventId = "missing-event"
    expect(isPlaythroughCompatible(founderRuntime, playthrough)).toBe(false)
  })
})

import { describe, expect, it } from "vitest"
import { founderExperience } from "@/data/experiences/founder-at-22"

describe("Founder at 22 scenario", () => {
  it("contains five ordered playable chapters", () => {
    expect(founderExperience.chapters).toHaveLength(5)
    expect(founderExperience.chapters.map((chapter) => chapter.title)).toEqual([
      "The Customer",
      "The Team",
      "The Offer",
      "The Conflict",
      "The Choice",
    ])
  })

  it("keeps the inspired canonical timeline separate from player decisions", () => {
    expect(founderExperience.storyType).toBe("Inspired Scenario")
    expect(founderExperience.originalTimeline).toHaveLength(5)
    expect(founderExperience.chapters.every((chapter) => chapter.decision.allowFreeText)).toBe(true)
  })

  it("provides all required environment modules", () => {
    expect(founderExperience.modules).toEqual(
      expect.arrayContaining(["home", "messages", "email", "calls", "finance", "team", "customers", "calendar", "files"]),
    )
  })
})

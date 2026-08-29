import { describe, expect, it, vi } from "vitest"
import { trackProductEvent } from "@/lib/analytics"

describe("privacy-safe product analytics", () => {
  it("emits allowlisted journey metadata without free-form story content", () => {
    const listener = vi.fn()
    window.addEventListener("lifeshift:analytics", listener)

    trackProductEvent("decision_made", {
      experienceId: "founder-at-22",
      decisionId: "customer-crisis",
      optionId: "investigate-incident",
      turn: 1,
      storyText: "private story content",
    } as never)

    expect(listener).toHaveBeenCalledOnce()
    const event = listener.mock.calls[0][0] as CustomEvent
    expect(event.detail).toMatchObject({ name: "decision_made", experienceId: "founder-at-22", turn: 1 })
    expect(JSON.stringify(event.detail)).not.toContain("private story content")
    window.removeEventListener("lifeshift:analytics", listener)
  })
})

export type ProductEventName =
  | "experience_started"
  | "decision_made"
  | "experience_completed"
  | "creator_generation_started"
  | "creator_generation_completed"
  | "creator_generation_failed"
  | "creator_preview_opened"
  | "ai_fallback"

type EventProperties = Record<string, string | number | boolean | null | undefined>

const allowedProperties: Record<ProductEventName, readonly string[]> = {
  experience_started: ["experienceId", "source"],
  decision_made: ["experienceId", "decisionId", "optionId", "turn"],
  experience_completed: ["experienceId", "endingId", "turns"],
  creator_generation_started: ["mode", "storyType"],
  creator_generation_completed: ["draftId", "mode", "decisionCount"],
  creator_generation_failed: ["errorCode"],
  creator_preview_opened: ["draftId", "decisionCount"],
  ai_fallback: ["requestType", "experienceId", "reason"],
}

export function trackProductEvent(name: ProductEventName, properties: EventProperties = {}): void {
  if (typeof window === "undefined") return
  const safeProperties = Object.fromEntries(
    allowedProperties[name]
      .filter((key) => key in properties)
      .map((key) => [key, properties[key]]),
  )
  window.dispatchEvent(new CustomEvent("lifeshift:analytics", {
    detail: { name, ...safeProperties, timestamp: Date.now() },
  }))
}

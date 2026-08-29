import { isPlayerModule, type Experience } from "@/types/lifeshift"
import type { Playthrough, SimulationScenario } from "@/types/simulation"

export interface ExperienceRuntime {
  schemaVersion: 1
  experience: Experience
  scenario: SimulationScenario
}

export interface RuntimeValidationIssue {
  path: string
  message: string
}

export type RuntimeValidationResult =
  | { success: true; data: ExperienceRuntime; issues: [] }
  | { success: false; issues: RuntimeValidationIssue[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function issue(issues: RuntimeValidationIssue[], path: string, message: string): void {
  issues.push({ path, message })
}

export function validateExperienceRuntime(value: unknown): RuntimeValidationResult {
  const issues: RuntimeValidationIssue[] = []
  if (!isRecord(value)) return { success: false, issues: [{ path: "runtime", message: "Runtime must be an object" }] }
  if (value.schemaVersion !== 1) issue(issues, "schemaVersion", "Unsupported runtime schema version")
  if (!isRecord(value.experience)) issue(issues, "experience", "Experience metadata is missing")
  if (!isRecord(value.scenario)) issue(issues, "scenario", "Simulation scenario is missing")
  if (issues.length) return { success: false, issues }

  const experience = value.experience as unknown as Experience
  const scenario = value.scenario as unknown as SimulationScenario
  if (!experience.id || experience.id !== scenario.id) issue(issues, "experience.id", "Experience and scenario IDs must match")
  if (!experience.slug || experience.slug !== scenario.slug) issue(issues, "experience.slug", "Experience and scenario slugs must match")
  if (!Number.isInteger(scenario.version) || scenario.version < 1) issue(issues, "scenario.version", "Scenario version must be a positive integer")
  if (!Array.isArray(scenario.anchors) || scenario.anchors.length < 1 || scenario.anchors.length > 24) {
    issue(issues, "scenario.anchors", "Scenario must contain between 1 and 24 anchors")
  }
  if (!isRecord(scenario.events)) issue(issues, "scenario.events", "Scenario events must be a map")
  if (!Array.isArray(scenario.endings) || scenario.endings.length < 1 || scenario.endings.length > 12) {
    issue(issues, "scenario.endings", "Scenario must contain between 1 and 12 endings")
  }
  if (!isRecord(scenario.initialState)) issue(issues, "scenario.initialState", "Initial world state is missing")
  if (!Array.isArray(experience.modules) || experience.modules.some((module) => !isPlayerModule(module))) {
    issue(issues, "experience.modules", "Experience contains an unknown player module")
  }
  if (!Array.isArray(experience.characters)) issue(issues, "experience.characters", "Experience characters must be a list")
  if (!Array.isArray(experience.messages)) issue(issues, "experience.messages", "Experience messages must be a list")
  if (!Array.isArray(experience.chapters) || experience.chapters.length < 1) issue(issues, "experience.chapters", "Experience must contain at least one chapter")
  if (issues.length) return { success: false, issues }

  const events = scenario.events
  const anchorIds = new Set<string>()
  const eventIds = new Set(Object.keys(events))
  for (const [index, anchor] of scenario.anchors.entries()) {
    if (!anchor?.id || anchorIds.has(anchor.id)) issue(issues, `scenario.anchors[${index}].id`, "Anchor ID is missing or duplicated")
    else anchorIds.add(anchor.id)
    if (!Array.isArray(anchor?.variants) || anchor.variants.length < 1) {
      issue(issues, `scenario.anchors[${index}].variants`, "Anchor must contain at least one variant")
      continue
    }
    for (const [variantIndex, variant] of anchor.variants.entries()) {
      if (!eventIds.has(variant.eventId)) {
        issue(issues, `scenario.anchors[${index}].variants[${variantIndex}].eventId`, `Unknown event ${variant.eventId}`)
      } else if (events[variant.eventId].anchorId !== anchor.id) {
        issue(issues, `scenario.events.${variant.eventId}.anchorId`, `Event must belong to anchor ${anchor.id}`)
      }
    }
  }
  if (!anchorIds.has(scenario.firstAnchorId)) issue(issues, "scenario.firstAnchorId", `Unknown first anchor ${scenario.firstAnchorId}`)
  if (!eventIds.has(scenario.firstEventId)) issue(issues, "scenario.firstEventId", `Unknown first event ${scenario.firstEventId}`)

  for (const [eventId, event] of Object.entries(events)) {
    if (!event || event.id !== eventId) issue(issues, `scenario.events.${eventId}.id`, "Event map key and ID must match")
    if (!anchorIds.has(event?.anchorId)) issue(issues, `scenario.events.${eventId}.anchorId`, `Unknown anchor ${event?.anchorId ?? ""}`)
    if (event?.decision && (!Array.isArray(event.decision.options) || event.decision.options.length < 2 || event.decision.options.length > 8)) {
      issue(issues, `scenario.events.${eventId}.decision.options`, "Decision must contain between 2 and 8 options")
    }
  }

  const characterIds = new Set<string>()
  for (const [index, character] of experience.characters.entries()) {
    if (!character.id || characterIds.has(character.id)) issue(issues, `experience.characters[${index}].id`, "Character ID is missing or duplicated")
    else characterIds.add(character.id)
  }
  for (const [index, message] of experience.messages.entries()) {
    if (!characterIds.has(message.characterId)) {
      issue(issues, `experience.messages[${index}].characterId`, `Unknown character ${message.characterId}`)
    }
  }

  return issues.length
    ? { success: false, issues }
    : { success: true, data: value as unknown as ExperienceRuntime, issues: [] }
}

export function assertExperienceRuntime(value: unknown): ExperienceRuntime {
  const result = validateExperienceRuntime(value)
  if (!result.success) {
    const first = result.issues[0]
    throw new Error(`Invalid experience runtime at ${first.path}: ${first.message}`)
  }
  return result.data
}

export function recoverExperienceRuntime(value: unknown, fallback: ExperienceRuntime): ExperienceRuntime {
  const result = validateExperienceRuntime(value)
  return result.success ? result.data : fallback
}

export function isPlaythroughCompatible(runtime: ExperienceRuntime, playthrough: Playthrough | null): boolean {
  if (!playthrough) return true
  return playthrough.experienceId === runtime.scenario.id
    && Boolean(runtime.scenario.events[playthrough.currentEventId])
    && runtime.scenario.anchors.some((anchor) => anchor.id === playthrough.currentAnchorId)
}

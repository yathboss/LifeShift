import { z } from "zod"
import { AIError } from "@/lib/ai/errors"
import { migratePersistedSimulation } from "@/lib/simulation/persistence"
import type { Playthrough, SimulationScenario } from "@/types/simulation"

export function validatedPlaythrough(value: unknown): Playthrough {
  const migrated = migratePersistedSimulation({ playthrough: value }, 2)
  if (!migrated.playthrough) throw new AIError("Invalid playthrough", "INVALID_PLAYTHROUGH", 422)
  return migrated.playthrough
}

export function validatedScenario(value: unknown, fallback: SimulationScenario, playthrough: Playthrough): SimulationScenario {
  if (value === undefined) return fallback
  if (!value || typeof value !== "object") throw new AIError("Invalid scenario", "INVALID_SCENARIO", 422)
  const candidate = value as Partial<SimulationScenario>
  const events = candidate.events && typeof candidate.events === "object" ? candidate.events : null
  const activeEvent = events?.[playthrough.currentEventId]
  if (
    typeof candidate.id !== "string" || candidate.id !== playthrough.experienceId ||
    !Array.isArray(candidate.anchors) || candidate.anchors.length < 1 || candidate.anchors.length > 12 ||
    !events || !activeEvent || !candidate.initialState || !Array.isArray(candidate.endings)
  ) throw new AIError("Invalid scenario", "INVALID_SCENARIO", 422)
  return candidate as SimulationScenario
}

export function aiErrorResponse(error: unknown, headers?: HeadersInit): Response {
  if (error instanceof z.ZodError) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
        },
      },
      { status: 422, headers },
    )
  }
  if (error instanceof AIError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.statusCode, headers })
  }
  console.error("AI route failed", error instanceof Error ? { name: error.name, message: error.message } : "Unknown error")
  return Response.json(
    { error: { code: "INTERNAL_ERROR", message: "The AI request could not be completed. The simulation is still safe." } },
    { status: 500, headers },
  )
}

export async function readJson(request: Request, options: { maxBytes?: number } = {}): Promise<unknown> {
  const maxBytes = options.maxBytes ?? 256_000
  const declaredLength = Number(request.headers.get("content-length"))
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new AIError("Request body is too large", "PAYLOAD_TOO_LARGE", 413)
  }
  try {
    const text = await request.text()
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new AIError("Request body is too large", "PAYLOAD_TOO_LARGE", 413)
    }
    return JSON.parse(text)
  } catch (error) {
    if (error instanceof AIError) throw error
    throw new AIError("Request body must be valid JSON", "INVALID_JSON", 400)
  }
}

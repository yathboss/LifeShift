import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { getAIProvider } from "@/lib/ai/config"
import { aiErrorResponse, readJson, validatedPlaythrough, validatedScenario } from "@/lib/ai/http"
import { CharacterMessageRequestSchema } from "@/lib/ai/schemas"
import { respondAsCharacter } from "@/lib/ai/services"
import { guardRequest } from "@/lib/server/request-guard"

export async function POST(request: Request): Promise<Response> {
  const guard = guardRequest(request, { scope: "ai:chat", limit: 30, windowMs: 60_000 })
  if (!guard.allowed) return guard.response!
  try {
    const body = CharacterMessageRequestSchema.parse(await readJson(request))
    if (body.character && body.character.id !== body.characterId) {
      return Response.json(
        { error: { code: "CHARACTER_MISMATCH", message: "Character identity does not match the request" } },
        { status: 422, headers: guard.headers },
      )
    }
    const playthrough = validatedPlaythrough(body.playthrough)
    const scenario = validatedScenario(body.scenario, founderScenario, playthrough)
    const provider = getAIProvider()
    const result = await respondAsCharacter({
      characterId: body.characterId,
      character: body.character,
      message: body.message,
      playthrough,
      scenario,
      messages: body.messages,
      memory: body.memory,
      provider,
    })
    return Response.json({ ...result, mode: provider.name === "mock" ? "mock" : "live" }, { headers: guard.headers })
  } catch (error) {
    return aiErrorResponse(error, guard.headers)
  }
}

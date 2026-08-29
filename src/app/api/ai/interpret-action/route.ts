import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { getAIProvider } from "@/lib/ai/config"
import { aiErrorResponse, readJson, validatedPlaythrough, validatedScenario } from "@/lib/ai/http"
import { ActionRequestSchema } from "@/lib/ai/schemas"
import { interpretPlayerAction } from "@/lib/ai/services"
import { guardRequest } from "@/lib/server/request-guard"

export async function POST(request: Request): Promise<Response> {
  const guard = guardRequest(request, { scope: "ai:action", limit: 30, windowMs: 60_000 })
  if (!guard.allowed) return guard.response!
  try {
    const body = ActionRequestSchema.parse(await readJson(request))
    const playthrough = validatedPlaythrough(body.playthrough)
    const scenario = validatedScenario(body.scenario, founderScenario, playthrough)
    const provider = getAIProvider()
    const result = await interpretPlayerAction({ input: body.input, playthrough, scenario, provider })
    return Response.json({ ...result, mode: provider.name === "mock" ? "mock" : "live" }, { headers: guard.headers })
  } catch (error) {
    return aiErrorResponse(error, guard.headers)
  }
}

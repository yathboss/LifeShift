import { getAIProvider } from "@/lib/ai/config"
import { aiErrorResponse, readJson } from "@/lib/ai/http"
import { NarrationRequestSchema } from "@/lib/ai/schemas"
import { narrateConsequence } from "@/lib/ai/services"
import type { NarrativeFacts } from "@/types/ai"
import { guardRequest } from "@/lib/server/request-guard"

export async function POST(request: Request): Promise<Response> {
  const guard = guardRequest(request, { scope: "ai:narration", limit: 30, windowMs: 60_000 })
  if (!guard.allowed) return guard.response!
  try {
    const body = NarrationRequestSchema.parse(await readJson(request))
    const provider = getAIProvider()
    const result = await narrateConsequence({ facts: body.facts as NarrativeFacts, provider })
    return Response.json({ ...result, mode: provider.name === "mock" ? "mock" : "live" }, { headers: guard.headers })
  } catch (error) {
    return aiErrorResponse(error, guard.headers)
  }
}

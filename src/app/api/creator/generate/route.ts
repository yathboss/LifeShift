import { z } from "zod"
import { getAIProvider } from "@/lib/ai/config"
import { aiErrorResponse, readJson } from "@/lib/ai/http"
import { compileExperienceDraft } from "@/lib/creator/compiler"
import { generateCreatorDraft } from "@/lib/creator/generator"
import { StorySubmissionSchema } from "@/lib/creator/schemas"
import { guardRequest } from "@/lib/server/request-guard"

const RequestSchema = z.object({ submission: StorySubmissionSchema })

export async function POST(request: Request): Promise<Response> {
  const guard = guardRequest(request, { scope: "creator:generate", limit: 6, windowMs: 60_000 })
  if (!guard.allowed) return guard.response!
  try {
    const body = RequestSchema.parse(await readJson(request, { maxBytes: 64_000 }))
    const provider = getAIProvider()
    const draft = await generateCreatorDraft(body.submission, { provider })
    compileExperienceDraft(draft)
    return Response.json({ draft, mode: provider.name === "mock" ? "mock" : "live" }, { headers: guard.headers })
  } catch (error) {
    return aiErrorResponse(error, guard.headers)
  }
}

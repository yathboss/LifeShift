import { getAIModeStatus } from "@/lib/ai/config"

export const dynamic = "force-dynamic"

export function GET(): Response {
  return Response.json(getAIModeStatus(), {
    headers: { "cache-control": "no-store" },
  })
}

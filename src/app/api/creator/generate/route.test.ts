import { describe, expect, it } from "vitest"
import { POST } from "@/app/api/creator/generate/route"
import { createStorySubmission, DEMO_STORY } from "@/lib/creator/generator"

describe("POST /api/creator/generate", () => {
  it("returns a validated fallback draft through the shared provider boundary", async () => {
    const request = new Request("http://localhost/api/creator/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submission: createStorySubmission({ rawStory: DEMO_STORY }) }),
    })

    const response = await POST(request)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.mode).toBe("mock")
    expect(body.draft.status).toBe("review")
    expect(body.draft.pipeline.compilation).toBe("complete")
  })

  it("rejects malformed submissions at the API boundary", async () => {
    const response = await POST(new Request("http://localhost/api/creator/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submission: { rawStory: "too short" } }),
    }))

    expect(response.status).toBe(422)
  })
})

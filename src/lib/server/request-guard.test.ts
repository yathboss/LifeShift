import { beforeEach, describe, expect, it } from "vitest"
import { guardRequest, resetRequestGuardsForTests } from "@/lib/server/request-guard"

describe("request guard", () => {
  beforeEach(() => resetRequestGuardsForTests())

  it("preserves a safe incoming request id for traceability", () => {
    const result = guardRequest(
      new Request("http://localhost/api/ai/interpret-action", {
        headers: { "x-request-id": "demo-request-123", "x-forwarded-for": "203.0.113.8" },
      }),
      { scope: "action", limit: 2, windowMs: 60_000, now: 1_000 },
    )

    expect(result.allowed).toBe(true)
    expect(result.requestId).toBe("demo-request-123")
    expect(result.headers.get("x-request-id")).toBe("demo-request-123")
  })

  it("creates a request id when the caller does not provide one", () => {
    const result = guardRequest(new Request("http://localhost/api/creator/generate"), {
      scope: "creator",
      limit: 1,
      windowMs: 60_000,
      now: 1_000,
    })

    expect(result.requestId).toMatch(/^[a-f0-9-]{36}$/i)
    expect(result.headers.get("x-request-id")).toBe(result.requestId)
  })

  it("rate limits by route scope and client without affecting other clients", async () => {
    const options = { scope: "chat", limit: 2, windowMs: 60_000, now: 1_000 }
    const firstClient = () => new Request("http://localhost/api/ai/character-message", {
      headers: { "x-forwarded-for": "203.0.113.10" },
    })

    expect(guardRequest(firstClient(), options).allowed).toBe(true)
    expect(guardRequest(firstClient(), options).allowed).toBe(true)
    const blocked = guardRequest(firstClient(), options)
    expect(blocked.allowed).toBe(false)
    expect(blocked.response?.status).toBe(429)
    expect(blocked.response?.headers.get("retry-after")).toBe("60")
    expect((await blocked.response?.json()).error.code).toBe("RATE_LIMITED")

    const otherClient = guardRequest(new Request("http://localhost/api/ai/character-message", {
      headers: { "x-forwarded-for": "203.0.113.11" },
    }), options)
    expect(otherClient.allowed).toBe(true)
  })

  it("starts a fresh window after the previous window expires", () => {
    const request = () => new Request("http://localhost/api/creator/generate", {
      headers: { "x-forwarded-for": "203.0.113.12" },
    })

    expect(guardRequest(request(), { scope: "creator", limit: 1, windowMs: 100, now: 1_000 }).allowed).toBe(true)
    expect(guardRequest(request(), { scope: "creator", limit: 1, windowMs: 100, now: 1_050 }).allowed).toBe(false)
    expect(guardRequest(request(), { scope: "creator", limit: 1, windowMs: 100, now: 1_101 }).allowed).toBe(true)
  })
})

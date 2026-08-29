interface RequestGuardOptions {
  scope: string
  limit: number
  windowMs: number
  now?: number
}

interface RateWindow {
  count: number
  resetAt: number
}

export interface RequestGuardResult {
  allowed: boolean
  requestId: string
  headers: Headers
  response?: Response
}

const windows = new Map<string, RateWindow>()
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,80}$/

function createRequestId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16)
    const value = character === "x" ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip") || "anonymous"
}

function pruneExpiredWindows(now: number): void {
  if (windows.size < 500) return
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key)
  }
}

export function guardRequest(request: Request, options: RequestGuardOptions): RequestGuardResult {
  const now = options.now ?? Date.now()
  const incomingRequestId = request.headers.get("x-request-id")
  const requestId = incomingRequestId && SAFE_REQUEST_ID.test(incomingRequestId)
    ? incomingRequestId
    : createRequestId()
  const key = `${options.scope}:${clientKey(request)}`
  const previous = windows.get(key)
  const window = !previous || previous.resetAt <= now
    ? { count: 0, resetAt: now + options.windowMs }
    : previous
  window.count += 1
  windows.set(key, window)
  pruneExpiredWindows(now)

  const remaining = Math.max(0, options.limit - window.count)
  const retryAfterSeconds = Math.max(1, Math.ceil((window.resetAt - now) / 1_000))
  const headers = new Headers({
    "x-request-id": requestId,
    "x-ratelimit-limit": String(options.limit),
    "x-ratelimit-remaining": String(remaining),
    "x-ratelimit-reset": String(Math.ceil(window.resetAt / 1_000)),
  })

  if (window.count <= options.limit) return { allowed: true, requestId, headers }

  headers.set("retry-after", String(retryAfterSeconds))
  return {
    allowed: false,
    requestId,
    headers,
    response: Response.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests. Please wait before trying again." }, requestId },
      { status: 429, headers },
    ),
  }
}

export function resetRequestGuardsForTests(): void {
  windows.clear()
}

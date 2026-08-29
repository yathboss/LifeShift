const FAILURE_THRESHOLD = 3
const DEFAULT_COOLDOWN_MS = 30_000

let consecutiveFailures = 0
let openUntil = 0
let lastFailureAt: number | null = null

function cooldownMs(): number {
  const configured = Number(process.env.AI_CIRCUIT_COOLDOWN_MS ?? DEFAULT_COOLDOWN_MS)
  return Number.isFinite(configured) && configured >= 1_000 ? configured : DEFAULT_COOLDOWN_MS
}

export function recordProviderSuccess(): void {
  consecutiveFailures = 0
  openUntil = 0
}

export function recordProviderFailure(now = Date.now()): void {
  consecutiveFailures += 1
  lastFailureAt = now
  if (consecutiveFailures >= FAILURE_THRESHOLD) openUntil = now + cooldownMs()
}

export function isProviderCircuitOpen(now = Date.now()): boolean {
  if (!openUntil) return false
  if (now < openUntil) return true
  consecutiveFailures = 0
  openUntil = 0
  return false
}

export function getProviderHealth(now = Date.now()) {
  const open = isProviderCircuitOpen(now)
  return {
    circuit: open ? "open" as const : "closed" as const,
    consecutiveFailures,
    lastFailureAt,
    retryAfterMs: open ? Math.max(0, openUntil - now) : 0,
  }
}

export function resetProviderHealthForTests(): void {
  consecutiveFailures = 0
  openUntil = 0
  lastFailureAt = null
}

import type { StateEffect, WorldState } from "@/types/simulation"

const boundedPrefixes = ["metrics.", "relationships.", "hiddenState."]
const boundedCompanyPaths = new Set(["company.founderEquity"])
const nonNegativeCompanyPaths = new Set([
  "company.cash",
  "company.monthlyRevenue",
  "company.monthlyExpenses",
  "company.customers",
  "company.teamSize",
  "company.valuation",
])

export function clampMetric(value: number, minimum = 0, maximum = 100): number {
  if (!Number.isFinite(value)) return minimum
  return Math.min(maximum, Math.max(minimum, value))
}

export function getStateValue(source: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, segment) => {
    if (!current || typeof current !== "object") return undefined
    return (current as Record<string, unknown>)[segment]
  }, source)
}

function setStateValue(target: object, path: string, value: unknown): void {
  const segments = path.split(".")
  let current = target as Record<string, unknown>
  for (const segment of segments.slice(0, -1)) {
    const next = current[segment]
    if (!next || typeof next !== "object") current[segment] = {}
    current = current[segment] as Record<string, unknown>
  }
  current[segments.at(-1)!] = value
}

function normalizeNumericPath(state: WorldState, path: string): void {
  const value = getStateValue(state, path)
  if (typeof value !== "number") return
  if (boundedPrefixes.some((prefix) => path.startsWith(prefix)) || boundedCompanyPaths.has(path)) {
    setStateValue(state, path, clampMetric(value))
  } else if (nonNegativeCompanyPaths.has(path)) {
    setStateValue(state, path, Number.isFinite(value) ? Math.max(0, value) : 0)
  }
}

export function normalizeWorldState(input: WorldState): WorldState {
  const state = structuredClone(input)
  const paths = [
    ...Object.keys(state.metrics).map((key) => `metrics.${key}`),
    ...Object.keys(state.relationships).map((key) => `relationships.${key}`),
    ...Object.keys(state.hiddenState).map((key) => `hiddenState.${key}`),
    ...Object.keys(state.company).map((key) => `company.${key}`),
  ]
  paths.forEach((path) => normalizeNumericPath(state, path))

  state.time = Number.isFinite(state.time) ? Math.max(0, Math.floor(state.time)) : 0

  // Time rollover logic
  if (state.time >= 1440) {
    state.day += Math.floor(state.time / 1440)
    state.time = state.time % 1440
  }
  
  state.day = Math.max(1, Number.isFinite(state.day) ? Math.floor(state.day) : 1)
  state.unlockedInformation = [...new Set(state.unlockedInformation.filter(Boolean))]
  state.completedEvents = [...new Set(state.completedEvents.filter(Boolean))]
  
  // Ensure LifeOS dictionaries exist for legacy saves
  state.emails = state.emails ?? {}
  state.calendar = state.calendar ?? {}
  state.documents = state.documents ?? {}
  state.notifications = state.notifications ?? {}
  state.tasks = state.tasks ?? {}
  
  return state
}

export function applyStateEffects(input: WorldState, effects: StateEffect[]): WorldState {
  const state = structuredClone(input)

  for (const effect of effects) {
    if (effect.type === "increment") {
      const current = getStateValue(state, effect.path)
      setStateValue(state, effect.path, (typeof current === "number" && Number.isFinite(current) ? current : 0) + effect.value)
    } else if (effect.type === "set") {
      setStateValue(state, effect.path, effect.value)
    } else if (effect.type === "unlock") {
      state.unlockedInformation = [...new Set([...state.unlockedInformation, effect.target])]
    } else {
      state.flags[effect.key] = effect.value
    }
  }

  return normalizeWorldState(state)
}

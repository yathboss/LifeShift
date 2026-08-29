import type { WorldState } from "@/types/simulation"

export function getMonthlyBurn(state: WorldState): number {
  return Math.max(0, state.company.monthlyExpenses - state.company.monthlyRevenue)
}

export function getRunway(state: WorldState): number {
  const burn = getMonthlyBurn(state)
  return burn <= 0 ? 99 : Math.max(0, state.company.cash / burn)
}

export function getChurnRisk(state: WorldState): number {
  return Math.round(
    Math.min(100, Math.max(0, state.hiddenState.novaRetailChurnRisk * 0.6 + (100 - state.metrics.customerTrust) * 0.4)),
  )
}

export function getTeamStability(state: WorldState): number {
  const relationshipAverage = (state.relationships.rohanTrust + state.relationships.meeraTrust) / 2
  return Math.round(
    Math.min(100, Math.max(0, state.metrics.teamMorale * 0.55 + relationshipAverage * 0.3 + state.hiddenState.teamLoyalty * 0.15)),
  )
}

export function getCompanyHealth(state: WorldState): "fragile" | "surviving" | "stable" | "strong" {
  const score =
    Math.min(100, getRunway(state) * 7) * 0.3 +
    state.metrics.customerTrust * 0.25 +
    state.metrics.productStability * 0.25 +
    getTeamStability(state) * 0.2
  if (score >= 76) return "strong"
  if (score >= 60) return "stable"
  if (score >= 42) return "surviving"
  return "fragile"
}

export function getRelationshipStatus(value: number): "Strong" | "Healthy" | "Tense" | "Strained" | "Critical" {
  if (value >= 80) return "Strong"
  if (value >= 60) return "Healthy"
  if (value >= 40) return "Tense"
  if (value >= 20) return "Strained"
  return "Critical"
}

export function getFinancePresentation(state: WorldState) {
  const runwayMonths = getRunway(state)
  return {
    cash: state.company.cash,
    monthlyRevenue: state.company.monthlyRevenue,
    monthlyExpenses: state.company.monthlyExpenses,
    netBurn: getMonthlyBurn(state),
    runwayMonths,
    runwayStatus: runwayMonths < 3 ? "Critical" : runwayMonths < 6 ? "Watch closely" : "Healthy",
  } as const
}

export function getRelationshipPresentation(
  state: WorldState,
  characterId: "rohan" | "meera" | "sarah" | "vikram",
): ReturnType<typeof getRelationshipStatus> {
  return getRelationshipStatus(state.relationships[`${characterId}Trust`])
}

export function getTeamPresentation(state: WorldState) {
  const morale = state.metrics.teamMorale >= 75 ? "Strong" : state.metrics.teamMorale < 40 ? "Concerned" : "Steady"
  const workload = state.hiddenState.meeraFlightRisk >= 70 ? "Critical" : state.hiddenState.meeraFlightRisk >= 45 ? "Very High" : "High"
  const concern = state.hiddenState.meeraFlightRisk >= 70
    ? "Knowledge-transfer activity suggests someone may be preparing to leave."
    : state.hiddenState.meeraFlightRisk >= 45
      ? "Workload and role clarity are becoming recurring concerns."
      : "The team is stretched, but concerns remain manageable."
  return { morale, workload, concern, cofounderRelationship: getRelationshipPresentation(state, "rohan") } as const
}

export function getCustomerPresentation(state: WorldState) {
  const risk = getChurnRisk(state)
  const health = risk >= 70 ? "Critical" : risk >= 50 ? "At Risk" : "Stable"
  const signal = risk >= 70
    ? "Escalations are becoming direct and time-sensitive."
    : risk >= 50
      ? "Recent communication indicates confidence is deteriorating."
      : "Recent communication is constructive."
  return {
    accountName: "NovaRetail",
    health,
    relationship: getRelationshipPresentation(state, "sarah"),
    signal,
    activeAccounts: state.company.customers,
  } as const
}

import type { NegotiationProposal } from "@/types/ai"
import type { Playthrough } from "@/types/simulation"

export interface NegotiationEvaluation {
  status: "accepted" | "rejected" | "counteroffer" | "needs_information"
  reason: string
}

export function evaluateNegotiationProposal(
  characterId: string,
  proposal: NegotiationProposal,
  playthrough: Playthrough,
): NegotiationEvaluation {
  const state = playthrough.worldState
  if (characterId === "sarah") {
    if (!proposal.extensionDays && !proposal.deadlineHours && proposal.serviceCreditPercent === undefined) {
      return { status: "needs_information", reason: "Sarah needs a deadline, extension, or concrete remedy." }
    }
    if ((proposal.serviceCreditPercent ?? 0) > 25) {
      return { status: "rejected", reason: "The service credit is not financially credible for the company." }
    }
    if ((proposal.deadlineHours ?? 24) < 12 || (proposal.extensionDays ?? 30) > 60) {
      return { status: "counteroffer", reason: "The delivery deadline or extension is not operationally credible." }
    }
    return { status: "accepted", reason: "The proposal has a concrete remedy, review window, and credible reporting deadline." }
  }

  if (characterId === "meera") {
    if ((proposal.salaryIncrease ?? 0) > state.company.cash * 0.5) {
      return { status: "rejected", reason: "The company cannot afford that salary increase with its current cash." }
    }
    if (proposal.salaryIncrease === undefined && proposal.equityOffer === undefined && !proposal.reviewCondition) {
      return { status: "needs_information", reason: "Meera needs a specific compensation, equity, or review commitment." }
    }
    return { status: "accepted", reason: "The proposal is specific and fits the company's present resources." }
  }

  if (characterId === "vikram") {
    if (proposal.amount === undefined || proposal.equityPercent === undefined) {
      return { status: "needs_information", reason: "Vikram needs both an investment amount and an equity percentage." }
    }
    const leverage = (state.metrics.customerTrust + state.metrics.productStability + state.metrics.investorConfidence) / 3
    if (proposal.equityPercent < 8 || proposal.amount > 20_000_000) {
      return { status: "rejected", reason: "The valuation is outside a credible range for the current company." }
    }
    if (leverage < 65 && (!proposal.vetoRights || proposal.equityPercent < 16)) {
      return { status: "counteroffer", reason: "Current customer and product leverage does not support that equity and control position." }
    }
    return { status: "accepted", reason: "The economics and governance terms fit the company's current leverage." }
  }

  return { status: "needs_information", reason: "This character does not have an active structured negotiation." }
}

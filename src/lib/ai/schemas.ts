import { z } from "zod"

const AIParameterSchema = z.union([z.string().max(500), z.number().finite(), z.boolean()])

export const InterpretedActionSchema = z
  .object({
    intent: z.string().min(1).max(80),
    target: z.string().min(1).max(80).optional(),
    actions: z.array(z.string().min(1).max(100)).max(8),
    parameters: z.record(z.string(), AIParameterSchema).optional(),
    tone: z.string().min(1).max(60).optional(),
    reasoningSummary: z.string().min(1).max(280).optional(),
    confidence: z.number().min(0).max(1),
  })
  .strict()

export const NegotiationProposalSchema = z
  .object({
    amount: z.number().nonnegative().optional(),
    equityPercent: z.number().min(0).max(100).optional(),
    serviceCreditPercent: z.number().min(0).max(100).optional(),
    extensionDays: z.number().int().min(0).max(365).optional(),
    deadlineHours: z.number().int().min(1).max(720).optional(),
    boardSeat: z.enum(["none", "observer", "voting"]).optional(),
    vetoRights: z.boolean().optional(),
    salaryIncrease: z.number().nonnegative().optional(),
    equityOffer: z.number().min(0).max(20).optional(),
    reviewCondition: z.string().max(160).optional(),
  })
  .strict()

export const CharacterResponseSchema = z
  .object({
    message: z.string().min(1).max(1_200),
    proposal: NegotiationProposalSchema.optional(),
    proposalStatus: z.enum(["accepted", "rejected", "counteroffer", "needs_information"]).optional(),
    rememberedFacts: z.array(z.string().max(180)).max(4).optional(),
  })
  .strict()

export const NarrativeResponseSchema = z.object({ narrative: z.string().min(1).max(1_500) }).strict()

export const ConversationMessageSchema = z
  .object({
    id: z.string().min(1).max(120),
    role: z.enum(["player", "character", "system"]),
    content: z.string().min(1).max(2_000),
    timestamp: z.number().nonnegative(),
  })
  .strict()

export const RuntimeCharacterSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  role: z.string().min(1).max(160),
  personality: z.array(z.string().min(1).max(100)).max(12),
  goals: z.array(z.string().min(1).max(180)).max(12),
  concerns: z.array(z.string().min(1).max(180)).max(12),
  communicationStyle: z.string().min(1).max(300),
  knowledge: z.array(z.string().min(1).max(240)).max(20),
  privateKnowledge: z.array(z.string().min(1).max(240)).max(10).optional(),
  relationshipStatePath: z.string().max(120),
}).strict()

export const ActionRequestSchema = z
  .object({
    input: z.string().trim().min(1).max(2_000),
    playthrough: z.unknown(),
    scenario: z.unknown().optional(),
  })
  .strict()

export const CharacterMessageRequestSchema = z
  .object({
    characterId: z.string().min(1).max(120),
    character: RuntimeCharacterSchema.optional(),
    message: z.string().trim().min(1).max(2_000),
    playthrough: z.unknown(),
    scenario: z.unknown().optional(),
    messages: z.array(ConversationMessageSchema).max(12).default([]),
    memory: z
      .object({ summary: z.string().max(1_000), importantFacts: z.array(z.string().max(180)).max(12) })
      .default({ summary: "", importantFacts: [] }),
  })
  .strict()

export const NarrationRequestSchema = z
  .object({
    facts: z.object({
      title: z.string().max(240),
      narrative: z.string().max(2_000),
      visibleChanges: z.array(z.unknown()).max(30),
      conditions: z.array(z.string().max(240)).max(10).optional(),
      playerTone: z.string().max(80).optional(),
    }),
  })
  .strict()

export const INTERPRETED_ACTION_JSON_SCHEMA = {
  type: "object",
  properties: {
    intent: { type: "string" },
    target: { anyOf: [{ type: "string" }, { type: "null" }] },
    actions: { type: "array", items: { type: "string" } },
    parameters: {
      anyOf: [
        { type: "object", additionalProperties: { anyOf: [{ type: "string" }, { type: "number" }, { type: "boolean" }] } },
        { type: "null" },
      ],
    },
    tone: { anyOf: [{ type: "string" }, { type: "null" }] },
    reasoningSummary: { anyOf: [{ type: "string" }, { type: "null" }] },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["intent", "target", "actions", "parameters", "tone", "reasoningSummary", "confidence"],
  additionalProperties: false,
} as const

export const CHARACTER_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    message: { type: "string" },
    proposal: {
      anyOf: [
        {
          type: "object",
          properties: {
            amount: { anyOf: [{ type: "number" }, { type: "null" }] },
            equityPercent: { anyOf: [{ type: "number" }, { type: "null" }] },
            serviceCreditPercent: { anyOf: [{ type: "number" }, { type: "null" }] },
            extensionDays: { anyOf: [{ type: "number" }, { type: "null" }] },
            deadlineHours: { anyOf: [{ type: "number" }, { type: "null" }] },
            boardSeat: { anyOf: [{ type: "string", enum: ["none", "observer", "voting"] }, { type: "null" }] },
            vetoRights: { anyOf: [{ type: "boolean" }, { type: "null" }] },
            salaryIncrease: { anyOf: [{ type: "number" }, { type: "null" }] },
            equityOffer: { anyOf: [{ type: "number" }, { type: "null" }] },
            reviewCondition: { anyOf: [{ type: "string" }, { type: "null" }] },
          },
          required: ["amount", "equityPercent", "serviceCreditPercent", "extensionDays", "deadlineHours", "boardSeat", "vetoRights", "salaryIncrease", "equityOffer", "reviewCondition"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },
    proposalStatus: { anyOf: [{ type: "string", enum: ["accepted", "rejected", "counteroffer", "needs_information"] }, { type: "null" }] },
    rememberedFacts: { anyOf: [{ type: "array", items: { type: "string" } }, { type: "null" }] },
  },
  required: ["message", "proposal", "proposalStatus", "rememberedFacts"],
  additionalProperties: false,
} as const

export const NARRATIVE_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: { narrative: { type: "string" } },
  required: ["narrative"],
  additionalProperties: false,
} as const

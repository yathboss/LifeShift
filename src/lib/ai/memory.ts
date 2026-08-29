import type { ConversationMemory, ConversationMessage } from "@/types/ai"

const COMMITMENT_PATTERN = /\b(i (?:will|won't|promise|commit)|we (?:will|won't|promise|commit))\b/i

export function compactConversationMemory(
  messages: ConversationMessage[],
  previous: ConversationMemory = { summary: "", importantFacts: [] },
): ConversationMemory {
  const older = messages.slice(0, -10)
  const facts = older
    .filter((message) => message.role === "player" && COMMITMENT_PATTERN.test(message.content))
    .map((message) => message.content.slice(0, 180))
  const importantFacts = [...new Set([...previous.importantFacts, ...facts])].slice(-12)
  const summary = older.length
    ? `Earlier discussion covered ${older.slice(-4).map((message) => message.content.slice(0, 60)).join("; ")}.`
    : previous.summary
  return { summary: summary.slice(0, 1_000), importantFacts }
}

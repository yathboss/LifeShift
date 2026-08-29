import type { Metadata } from "next"
import { GeneratedResults } from "@/components/creator/generated-results"

export const metadata: Metadata = { title: "Creator preview results" }

export default async function GeneratedResultsPage({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params
  return <GeneratedResults draftId={draftId} />
}

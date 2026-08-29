import type { Metadata } from "next"
import { GeneratedPlayer } from "@/components/creator/generated-player"

export const metadata: Metadata = { title: "Creator preview" }

export default async function GeneratedPlayPage({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params
  return <GeneratedPlayer draftId={draftId} />
}

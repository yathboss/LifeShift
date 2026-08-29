import type { Metadata } from "next"
import { CreatorStudio } from "@/components/creator/creator-studio"

export const metadata: Metadata = { title: "LifeShift Studio" }

export default async function CreatorStudioPage({ params }: { params: Promise<{ draftId: string }> }) {
  const { draftId } = await params
  return <CreatorStudio draftId={draftId} />
}

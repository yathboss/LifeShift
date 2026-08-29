import { notFound } from "next/navigation"
import { ResultsView } from "@/components/results/results-view"
import { ResultsReflection } from "@/components/results/results-reflection"

export const metadata = { title: "Your LifeShift — Founder at 22" }

export default async function ResultsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug !== "founder-at-22") notFound()
  return <><ResultsView /><ResultsReflection /></>
}

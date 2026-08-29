import { notFound } from "next/navigation"
import { EntrySequence } from "@/components/experience/entry-sequence"

export default async function EnterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug !== "founder-at-22") notFound()
  return <EntrySequence />
}

import { notFound } from "next/navigation"
import { PlayerShell } from "@/components/player/player-shell"

export const metadata = { title: "Founder at 22 — In progress" }

export default async function PlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug !== "founder-at-22") notFound()
  return <PlayerShell />
}

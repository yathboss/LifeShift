"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSimulationStore } from "@/store/simulation-store"
import { getSessionDestination } from "@/lib/simulation/session"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"

const lines = [
  { text: "You are now Aarav.", delay: 0.1, className: "text-4xl sm:text-6xl font-semibold tracking-[-0.05em]" },
  { text: "Age 22 · Bengaluru · Founder & CEO", delay: 0.55, className: "text-sm sm:text-base text-text-muted" },
  { text: "143 days since launch.", delay: 1, className: "font-mono text-xs uppercase tracking-[0.18em] text-accent" },
  { text: "Your company may have less than five months left.", delay: 1.35, className: "max-w-2xl text-2xl sm:text-4xl leading-tight text-text" },
  { text: "This is your life now.", delay: 1.8, className: "text-sm text-text-faint" },
]

export function EntrySequence() {
  const start = useSimulationStore((state) => state.start)
  const playthrough = useSimulationStore((state) => state.playthrough)
  const destination = getSessionDestination(playthrough, founderScenario.id, {
    enter: "/enter/founder-at-22",
    play: "/play/founder-at-22",
    results: "/results/founder-at-22",
  })
  const label = destination.kind === "resume" ? "Resume journey" : destination.kind === "results" ? "View results" : "Begin"

  return (
    <main id="main-content" data-page-role="identity-transition" className="fine-grid relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-16 text-center">
      <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet/12 blur-[100px] animate-pulse-soft" />
      <div className="relative z-10 flex max-w-3xl flex-col items-center">
        <div className="mb-12 flex items-center gap-2 rounded-full border border-line bg-surface/80 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-text-faint"><MapPin className="size-3.5 text-accent" /> Bengaluru · 09:42 AM</div>
        {lines.map((line) => (
          <motion.p key={line.text} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: line.delay }} className={`mb-7 ${line.className}`}>
            {line.text}
          </motion.p>
        ))}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, delay: 2.1 }}>
          <Button asChild size="lg">
            <Link href={destination.kind === "start" ? "/play/founder-at-22" : destination.href} onClick={destination.kind === "start" ? () => start() : undefined}>{label} <ArrowRight className="size-4" /></Link>
          </Button>
        </motion.div>
      </div>
    </main>
  )
}

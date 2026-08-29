"use client"

import { useEffect } from "react"
import { LoaderCircle, Sparkles } from "lucide-react"
import { useSimulationStore } from "@/store/simulation-store"

export function ResultsReflection() {
  const reflection = useSimulationStore((state) => state.playthrough?.ai.reflection)
  const aiStatus = useSimulationStore((state) => state.aiStatus)
  const generateReflection = useSimulationStore((state) => state.generateReflection)

  useEffect(() => { void generateReflection() }, [generateReflection])

  return (
    <section className="border-t border-line bg-ink-soft/50 px-5 py-16 sm:px-8" aria-live="polite">
      <div className="mx-auto max-w-3xl rounded-3xl border border-violet/25 bg-violet/7 p-7 sm:p-9">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-violet"><Sparkles className="size-4" /> Reflection on this playthrough</p>
        {aiStatus?.type === "reflecting" && !reflection ? <p className="mt-5 inline-flex items-center gap-2 text-sm text-text-muted"><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> Reflecting on the path you created…</p> : <p className="mt-5 text-base leading-7 text-text-muted">{reflection ?? "Your reflection will appear after a completed playthrough."}</p>}
        <p className="mt-4 text-xs leading-5 text-text-faint">This summarizes decisions in this simulation. It does not claim psychological certainty.</p>
      </div>
    </section>
  )
}

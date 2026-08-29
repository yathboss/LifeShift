"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CircleAlert, LoaderCircle } from "lucide-react"
import { PlayerShell } from "@/components/player/player-shell"
import { Button } from "@/components/ui/button"
import { compileExperienceDraft, type CompiledExperienceBundle } from "@/lib/creator/compiler"
import { browserDraftRepository } from "@/lib/creator/draft-storage"
import { trackProductEvent } from "@/lib/analytics"

export function GeneratedPlayer({ draftId }: { draftId: string }) {
  const [runtime, setRuntime] = useState<CompiledExperienceBundle | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const draft = browserDraftRepository().load(draftId)
        if (!draft) throw new Error("This local creator draft was not found.")
        const compiled = compileExperienceDraft(draft)
        setRuntime(compiled)
        trackProductEvent("creator_preview_opened", { draftId, decisionCount: draft.decisions.filter((decision) => decision.confirmed).length })
      } catch (caught) { setError(caught instanceof Error ? caught.message : "Preview could not be compiled.") }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [draftId])
  const stableRuntime = useMemo(() => runtime ? { scenario: runtime.scenario, experience: runtime.experience } : null, [runtime])
  if (error) return <main id="main-content" data-page-role="creator-preview-simulation" className="grid min-h-dvh place-items-center px-5"><div className="panel max-w-lg p-8 text-center"><CircleAlert className="mx-auto size-7 text-danger-soft" /><h1 className="mt-4 text-2xl font-semibold">Preview unavailable</h1><p className="mt-3 text-sm text-text-muted">{error}</p><Button asChild className="mt-6"><Link href={`/create/${draftId}`}>Back to Studio</Link></Button></div></main>
  if (!stableRuntime) return <main id="main-content" data-page-role="creator-preview-simulation" className="grid min-h-dvh place-items-center"><p className="flex items-center gap-2 text-sm text-text-muted"><LoaderCircle className="size-4 animate-spin" /> Compiling your LifeShift…</p></main>
  return <PlayerShell runtime={stableRuntime} studioHref={`/create/${draftId}`} resultsHref={`/results/generated/${draftId}`} />
}

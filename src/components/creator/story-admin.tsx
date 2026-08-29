"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Check, ExternalLink, FileEdit, ShieldAlert, X } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { browserDraftRepository } from "@/lib/creator/draft-storage"
import type { CreatorDraft, ExperienceStatus } from "@/lib/creator/schemas"

export function StoryAdmin() {
  const [drafts, setDrafts] = useState<CreatorDraft[]>([])
  useEffect(() => {
    const timer = window.setTimeout(() => setDrafts(browserDraftRepository().list()), 0)
    return () => window.clearTimeout(timer)
  }, [])
  function status(id: string, next: ExperienceStatus) {
    const updated = browserDraftRepository().update(id, (draft) => ({ ...draft, status: next }))
    setDrafts((current) => current.map((draft) => draft.id === id ? updated : draft))
  }
  return <main id="main-content" className="min-h-dvh"><header className="border-b border-line px-5 py-4 sm:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between"><Logo /><Button asChild variant="secondary" size="sm"><Link href="/"><ArrowLeft className="size-3.5" /> Back to LifeShift</Link></Button></div></header><div className="mx-auto max-w-7xl px-5 py-12 sm:px-8"><p className="eyebrow">Editorial review</p><h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em]">Submitted stories</h1><p className="mt-4 max-w-2xl text-sm leading-6 text-text-muted">Local prototype queue. Approval changes draft status only; it does not publish or send data anywhere.</p>{drafts.length === 0 ? <div className="panel mt-10 p-10 text-center"><ShieldAlert className="mx-auto size-7 text-text-faint" /><h2 className="mt-4 text-xl font-semibold">No local submissions yet</h2><Button asChild className="mt-6"><Link href="/create">Share a story</Link></Button></div> : <div className="mt-10 overflow-x-auto rounded-2xl border border-line"><table className="w-full min-w-[850px] border-collapse text-left"><thead className="bg-ink-soft"><tr className="text-[10px] uppercase tracking-widest text-text-faint">{["Title","Type","Submitted","Potential","Status","Actions"].map((item)=><th key={item} className="border-b border-line px-4 py-4 font-semibold">{item}</th>)}</tr></thead><tbody>{drafts.map((draft)=><tr key={draft.id} className="border-b border-line last:border-0"><td className="px-4 py-5"><p className="font-semibold">{draft.title}</p>{draft.moderation.status !== "clear" && <p className="mt-1 text-xs text-amber">Requires sensitive review</p>}</td><td className="px-4 py-5 text-sm text-text-muted">{draft.provenance.replaceAll("_"," ")}</td><td className="px-4 py-5 font-mono text-xs text-text-faint">{new Date(draft.createdAt).toLocaleDateString("en-IN")}</td><td className="px-4 py-5"><span className="font-mono text-accent">{draft.playabilityScore}</span><span className="text-text-faint"> / 100</span></td><td className="px-4 py-5"><span className="rounded-full border border-line bg-surface px-3 py-1 font-mono text-[10px] uppercase">{draft.status}</span></td><td className="px-4 py-5"><div className="flex gap-1"><Button asChild size="icon" variant="ghost" aria-label={`Open ${draft.title}`}><Link href={`/create/${draft.id}`}><ExternalLink className="size-4" /></Link></Button><Button size="icon" variant="ghost" onClick={()=>status(draft.id,"ready")} aria-label={`Approve ${draft.title}`}><Check className="size-4 text-success" /></Button><Button size="icon" variant="ghost" onClick={()=>status(draft.id,"rejected")} aria-label={`Reject ${draft.title}`}><X className="size-4 text-danger-soft" /></Button><Button size="icon" variant="ghost" onClick={()=>status(draft.id,"draft")} aria-label={`Convert ${draft.title} to draft`}><FileEdit className="size-4 text-violet" /></Button></div></td></tr>)}</tbody></table></div>}</div></main>
}

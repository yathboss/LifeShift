"use client"

import { FormEvent, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, CircleAlert, FileText, ListChecks, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { browserDraftRepository } from "@/lib/creator/draft-storage"
import { trackProductEvent } from "@/lib/analytics"
import { createStorySubmission, DEMO_STORY } from "@/lib/creator/generator"
import type { CreatorDraft, StorySubmission } from "@/lib/creator/schemas"

const categories = ["Career", "Startup", "Education", "Creator", "Technology", "Relationships", "Migration", "Personal Growth", "Leadership", "Money", "Life Decision", "Other"]
const steps = ["Understanding your story", "Building the timeline", "Finding turning points", "Creating characters", "Designing your LifeShift"]
const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-base text-text outline-none transition placeholder:text-text-faint focus:border-accent/50 focus:ring-2 focus:ring-accent/15"

type GuidedKey = "happened" | "people" | "difficulty" | "decision" | "options" | "choice" | "afterward" | "understood"
const guidedQuestions: Array<[GuidedKey, string]> = [
  ["happened", "What happened?"],
  ["people", "Who were the important people involved?"],
  ["difficulty", "What made the situation difficult?"],
  ["decision", "What important decision did you face?"],
  ["options", "What options did you think you had?"],
  ["choice", "What did you choose?"],
  ["afterward", "What happened afterward?"],
  ["understood", "What do you wish people understood about that moment?"],
]

export function CreateStoryForm() {
  const router = useRouter()
  const [mode, setMode] = useState<"free" | "guided">("free")
  const [story, setStory] = useState("")
  const [guided, setGuided] = useState<Record<GuidedKey, string>>({ happened: "", people: "", difficulty: "", decision: "", options: "", choice: "", afterward: "", understood: "" })
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState("Life Decision")
  const [year, setYear] = useState("")
  const [location, setLocation] = useState("")
  const [sourceUrl, setSourceUrl] = useState("")
  const [storyType, setStoryType] = useState<StorySubmission["storyType"]>("my_real_story")
  const [useRealNames, setUseRealNames] = useState(false)
  const [changeLocations, setChangeLocations] = useState(false)
  const [keepPrivate, setKeepPrivate] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(-1)
  const [error, setError] = useState("")
  const guidedStory = useMemo(() => guidedQuestions.map(([key, question]) => guided[key].trim() ? `${question} ${guided[key].trim()}` : "").filter(Boolean).join("\n\n"), [guided])
  const rawStory = mode === "free" ? story : guidedStory

  function loadDemo() {
    setMode("free")
    setStory(DEMO_STORY)
    setTitle("The ₹35 LPA Decision")
    setCategory("Career")
    setStoryType("inspired_scenario")
    setError("")
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (rawStory.trim().length < 20) {
      setError("Tell us a little more so LifeShift can find a meaningful decision.")
      return
    }
    setProcessing(true)
    setError("")
    setProgress(0)
    trackProductEvent("creator_generation_started", { mode, storyType })
    const interval = window.setInterval(() => setProgress((current) => Math.min(steps.length - 1, current + 1)), 420)
    try {
      const submission = createStorySubmission({
        rawStory,
        mode,
        guidedAnswers: mode === "guided" ? guided : undefined,
        title: title || undefined,
        category,
        approximateYear: year || undefined,
        location: location || undefined,
        sourceUrl: sourceUrl || undefined,
        storyType,
        privacy: { useRealNames, anonymizePeople: !useRealNames, changeCompanyNames: !useRealNames, changeLocations, keepPrivate },
      })
      const response = await fetch("/api/creator/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ submission }) })
      const payload = await response.json() as { draft?: CreatorDraft; error?: { message?: string } }
      if (!response.ok || !payload.draft) throw new Error(payload.error?.message ?? "LifeShift could not generate this draft.")
      setProgress(steps.length)
      browserDraftRepository().save(payload.draft)
      trackProductEvent("creator_generation_completed", { draftId: payload.draft.id, mode, decisionCount: payload.draft.decisions.length })
      router.push(`/create/${payload.draft.id}`)
    } catch (caught) {
      trackProductEvent("creator_generation_failed", { errorCode: "GENERATION_FAILED" })
      setError(caught instanceof Error ? caught.message : "LifeShift could not generate this draft.")
      setProcessing(false)
    } finally {
      window.clearInterval(interval)
    }
  }

  if (processing) {
    return (
      <section className="mx-auto max-w-3xl py-16 text-center" aria-live="polite">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-accent/25 bg-accent/8"><Sparkles className="size-7 animate-pulse text-accent motion-reduce:animate-none" /></div>
        <p className="eyebrow mt-7">Story-to-LifeShift generator</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em]">Your story is taking shape.</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-text-muted">LifeShift separates what you told us from its suggestions. You can correct every important detail next.</p>
        <ol className="panel mx-auto mt-10 max-w-xl p-4 text-left">
          {steps.map((label, index) => <li key={label} className="flex min-h-12 items-center gap-3 border-b border-line px-3 last:border-0">{index < progress ? <Check className="size-4 text-success" /> : index === progress ? <LoaderCircle className="size-4 animate-spin text-accent motion-reduce:animate-none" /> : <span className="size-4 rounded-full border border-line-strong" />}<span className={index <= progress ? "text-sm text-text" : "text-sm text-text-faint"}>{label}</span></li>)}
        </ol>
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div className="lg:sticky lg:top-28">
          <p className="eyebrow">Share your story</p>
          <h1 className="mt-5 text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">Tell us what happened.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-text-muted">LifeShift will help turn the important decisions into an interactive experience. Write naturally—you do not need to structure it.</p>
          <div className="mt-8 rounded-2xl border border-accent/20 bg-accent/6 p-5"><p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-accent" /> Privacy-safe by default</p><p className="mt-2 text-xs leading-5 text-text-muted">Names and companies are changed unless you choose otherwise. A submitted real story is never presented as verified.</p></div>
          <Button type="button" variant="secondary" className="mt-5" onClick={loadDemo}><Sparkles className="size-4" /> Load ₹35 LPA demo story</Button>
        </div>

        <form onSubmit={submit} className="panel overflow-hidden">
          <div className="border-b border-line p-5 sm:p-7">
            <div className="grid grid-cols-2 rounded-xl border border-line bg-ink p-1" aria-label="Story writing mode">
              <button type="button" onClick={() => setMode("free")} aria-pressed={mode === "free"} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${mode === "free" ? "bg-surface-raised text-text" : "text-text-muted"}`}><FileText className="size-4" /> Write freely</button>
              <button type="button" onClick={() => setMode("guided")} aria-pressed={mode === "guided"} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${mode === "guided" ? "bg-surface-raised text-text" : "text-text-muted"}`}><ListChecks className="size-4" /> Guide me</button>
            </div>
            {mode === "free" ? <div className="mt-6"><label htmlFor="story" className="text-sm font-semibold">Your story</label><textarea id="story" value={story} onChange={(event) => setStory(event.target.value)} rows={12} maxLength={30_000} placeholder="Tell us what happened, who was involved, what decisions you faced, and what happened afterward…" className={`${inputClass} min-h-72 py-4 leading-7`} /><p className="mt-2 text-right font-mono text-[10px] text-text-faint">{story.length.toLocaleString()} / 30,000</p></div> : <div className="mt-6 grid gap-5">{guidedQuestions.map(([key, question]) => <label key={key} className="text-sm font-semibold">{question}<textarea value={guided[key]} onChange={(event) => setGuided((current) => ({ ...current, [key]: event.target.value }))} rows={3} className={`${inputClass} py-3 font-normal leading-6`} /></label>)}</div>}
          </div>

          <div className="grid gap-5 border-b border-line p-5 sm:grid-cols-2 sm:p-7">
            <label className="text-sm font-semibold">Story title <span className="font-normal text-text-faint">(optional)</span><input value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder="LifeShift can suggest one" /></label>
            <label className="text-sm font-semibold">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-sm font-semibold">Approximate year <span className="font-normal text-text-faint">(optional)</span><input value={year} onChange={(event) => setYear(event.target.value)} className={inputClass} placeholder="e.g. 2024" /></label>
            <label className="text-sm font-semibold">Location <span className="font-normal text-text-faint">(optional)</span><input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} placeholder="City or region" /></label>
            <label className="text-sm font-semibold sm:col-span-2">Source link <span className="font-normal text-text-faint">(optional; never scraped)</span><input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} className={inputClass} placeholder="https://…" /></label>
          </div>

          <fieldset className="border-b border-line p-5 sm:p-7"><legend className="text-sm font-semibold">What kind of story is this?</legend><div className="mt-4 grid gap-2 sm:grid-cols-2">{([
            ["my_real_story", "My real story", "You personally experienced it."], ["someone_elses_story", "Someone else's story", "Submitted as an unverified account."], ["inspired_scenario", "Inspired scenario", "Based on real situations, but modified."], ["fictional_scenario", "Fictional scenario", "Created for LifeShift."],
          ] as const).map(([value, label, help]) => <label key={value} className={`cursor-pointer rounded-xl border p-4 transition ${storyType === value ? "border-accent/40 bg-accent/7" : "border-line bg-surface"}`}><span className="flex items-start gap-3"><input type="radio" name="storyType" value={value} checked={storyType === value} onChange={() => setStoryType(value)} className="mt-1 accent-cyan-300" /><span><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs leading-5 text-text-muted">{help}</span></span></span></label>)}</div></fieldset>

          <fieldset className="p-5 sm:p-7"><legend className="text-sm font-semibold">Privacy</legend><div className="mt-4 grid gap-3">{[
            ["Use real names", "Only choose this if everyone involved can safely be named.", useRealNames, setUseRealNames],
            ["Change locations", "Replace location details in the generated experience.", changeLocations, setChangeLocations],
            ["Keep story private", "The draft stays in this browser and is not published.", keepPrivate, setKeepPrivate],
          ].map(([label, help, checked, setter]) => <label key={String(label)} className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4"><span><span className="block text-sm font-medium">{String(label)}</span><span className="mt-1 block text-xs text-text-faint">{String(help)}</span></span><input type="checkbox" checked={Boolean(checked)} onChange={(event) => (setter as (value: boolean) => void)(event.target.checked)} className="size-5 accent-cyan-300" /></label>)}</div>
            {error && <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/8 p-4 text-sm text-danger-soft"><CircleAlert className="mt-0.5 size-4 shrink-0" />{error}</div>}
            <div className="mt-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"><p className="max-w-md text-xs leading-5 text-text-faint">LifeShift proposes; you confirm. Important relationships, outcomes, and financial values remain editable.</p><Button type="submit" size="lg">Turn into a LifeShift <ArrowRight className="size-4" /></Button></div>
          </fieldset>
        </form>
      </div>
    </div>
  )
}

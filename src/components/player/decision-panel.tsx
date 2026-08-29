"use client"

import { FormEvent, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, CircleHelp, Clock3, CornerDownLeft, LoaderCircle, Search, Sparkles, Zap } from "lucide-react"
import { getAvailableOptions } from "@/lib/simulation/events"
import { formatCurrency } from "@/lib/simulation/engine"
import { useSimulationStore } from "@/store/simulation-store"
import type { StateEffect } from "@/types/simulation"

const pathLabels: Record<string, string> = {
  "company.cash": "Cash",
  "company.monthlyRevenue": "Monthly revenue",
  "company.monthlyExpenses": "Monthly expenses",
  "company.customers": "Customers",
  "company.teamSize": "Team",
  "company.founderEquity": "Founder equity",
  "metrics.customerTrust": "Customer trust",
  "metrics.teamMorale": "Team morale",
  "metrics.founderStress": "Founder stress",
  "metrics.investorConfidence": "Investor confidence",
  "metrics.productStability": "Product stability",
  "metrics.publicReputation": "Public reputation",
  "relationships.rohanTrust": "Rohan relationship",
  "relationships.meeraTrust": "Meera relationship",
  "relationships.sarahTrust": "Sarah relationship",
  "relationships.vikramTrust": "Vikram relationship",
}

function formatEffect(effect: StateEffect): { label: string; value: string; positive: boolean } | null {
  if (effect.type === "flag") return null
  if (effect.type === "unlock") return { label: "Information unlocked", value: effect.target.replaceAll("-", " "), positive: true }
  const label = pathLabels[effect.path] ?? effect.path
  const raw = effect.type === "increment" ? effect.value : effect.value
  if (typeof raw !== "number") return { label, value: String(raw), positive: true }
  const sign = raw > 0 ? "+" : ""
  if (effect.path === "company.cash" || /revenue|expenses/i.test(effect.path)) {
    return { label, value: `${sign}${formatCurrency(raw)}`, positive: raw >= 0 }
  }
  const percentage = effect.path.startsWith("metrics.") || effect.path.startsWith("relationships.") || effect.path === "company.founderEquity"
  return { label, value: `${sign}${raw}${percentage ? "%" : ""}`, positive: raw >= 0 }
}

export function DecisionPanel() {
  const router = useRouter()
  const playthrough = useSimulationStore((state) => state.playthrough)
  const scenario = useSimulationStore((state) => state.scenario)
  const experience = useSimulationStore((state) => state.experience)
  const consequence = useSimulationStore((state) => state.activeConsequence)
  const triggered = useSimulationStore((state) => state.triggeredConsequences)
  const newEvents = useSimulationStore((state) => state.newEvents)
  const visibleChanges = useSimulationStore((state) => state.lastVisibleChanges)
  const feedback = useSimulationStore((state) => state.interpreterFeedback)
  const aiStatus = useSimulationStore((state) => state.aiStatus)
  const aiError = useSimulationStore((state) => state.aiError)
  const choose = useSimulationStore((state) => state.choose)
  const chooseCustom = useSimulationStore((state) => state.chooseCustom)
  const continueJourney = useSimulationStore((state) => state.continueJourney)
  const [custom, setCustom] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [whyOpen, setWhyOpen] = useState(false)
  const event = playthrough ? scenario.events[playthrough.currentEventId] : undefined
  const options = useMemo(
    () => (event?.decision && playthrough ? getAvailableOptions(event.decision, playthrough.worldState) : []),
    [event, playthrough],
  )

  async function submitCustom(eventObject: FormEvent) {
    eventObject.preventDefault()
    if (!custom.trim() || submitting) return
    setSubmitting(true)
    const accepted = await chooseCustom(custom)
    if (accepted) setCustom("")
    setSubmitting(false)
  }

  function continueToNextMoment() {
    const complete = playthrough?.status === "completed"
    continueJourney()
    if (complete) router.push(experience.slug === "founder-at-22" ? "/results/founder-at-22" : `/results/generated/${experience.slug}`)
  }

  if (!playthrough || !event) return null

  if (consequence) {
    const changes = visibleChanges.map(formatEffect).filter((change): change is NonNullable<typeof change> => Boolean(change))
    return (
      <section aria-live="polite" className="border-t border-line bg-ink-soft/95 p-4 sm:p-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="eyebrow">{consequence.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">{consequence.title}</h2>
              <p className="mt-3 text-sm leading-6 text-text-muted">{consequence.narrative}</p>
            </div>
            <button type="button" onClick={continueToNextMoment} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-ink transition hover:bg-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
              {playthrough.status === "completed" ? "See your LifeShift" : "Continue"} <ArrowRight className="size-4" />
            </button>
          </div>

          {changes.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Visible world changes">
              {changes.map((change) => (
                <span key={`${change.label}-${change.value}`} className="animate-rise rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-[10px] text-text-muted">
                  <span className="text-text-faint">{change.label}</span>{" "}
                  <span className={change.positive ? "text-accent" : "text-amber"}>{change.value}</span>
                </span>
              ))}
            </div>
          )}

          <div className="mt-4">
            <button type="button" aria-expanded={whyOpen} onClick={() => setWhyOpen((open) => !open)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-xs font-semibold text-text-muted hover:bg-surface hover:text-text"><CircleHelp className="size-4 text-violet" /> Why did this happen?</button>
            {whyOpen && <div className="mt-2 max-w-3xl rounded-2xl border border-violet/20 bg-violet/7 p-4 text-xs leading-6 text-text-muted"><p>This outcome came from the simulation option you chose and the world state at this turn. {changes.length > 0 ? `It changed ${changes.map((change) => `${change.label} ${change.value}`).join(", ")}.` : "It changed scenario flags or delayed pressure rather than a visible metric."}</p>{consequence.notes?.length ? <ul className="mt-2 list-disc space-y-1 pl-5">{consequence.notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}</div>}
          </div>

          {aiStatus?.type === "narrating" && <p className="mt-3 inline-flex items-center gap-2 text-xs text-violet" role="status"><LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" /> Updating the situation…</p>}

          {(triggered.length > 0 || newEvents.length > 0) && (
            <div className="mt-5 grid gap-2 md:grid-cols-2">
              {triggered.map((item) => (
                <div key={item.id} className="rounded-2xl border border-amber/25 bg-amber/7 p-4">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-amber"><Clock3 className="size-3.5" /> Earlier choice returned</p>
                  <p className="mt-2 text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-text-muted">{item.narrative}</p>
                </div>
              ))}
              {newEvents.map((item) => (
                <div key={item.id} className="rounded-2xl border border-violet/25 bg-violet/7 p-4">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-violet"><Zap className="size-3.5" /> New signal</p>
                  <p className="mt-2 text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-text-muted">{item.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }

  if (!event.decision) return null

  return (
    <section aria-labelledby="decision-heading" className="border-t border-line bg-ink-soft/95 p-4 sm:p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4">
          <p className="eyebrow">Decision required · Turn {playthrough.turn + 1}</p>
          <h2 id="decision-heading" className="mt-2 text-xl font-semibold">{event.decision.prompt}</h2>
          <p className="mt-1 text-xs text-text-faint">{event.decision.description ?? "The world will react to the state you have created."}</p>
        </div>
        <div className={`grid gap-2 ${options.length > 3 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
          {options.map((option) => (
            <button key={option.id} type="button" aria-label={`Choose: ${option.label}`} onClick={() => choose(option.id)} className="group min-h-24 cursor-pointer rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-accent/40 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
              <span className="flex items-center justify-between gap-3 text-sm font-semibold text-text">{option.label}<ArrowRight className="size-3.5 text-text-faint transition group-hover:text-accent" /></span>
              {option.description && <span className="mt-2 block text-xs leading-5 text-text-faint">{option.description}</span>}
              {option.intent === "investigate" && <span className="mt-3 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-violet"><Search className="size-3" /> May unlock information</span>}
            </button>
          ))}
        </div>
        <form onSubmit={submitCustom} className="mt-3">
          <label htmlFor="custom-decision" className="mb-2 flex items-center gap-2 text-xs font-medium text-text-muted"><Sparkles className="size-3.5 text-violet" /> Describe another available approach</label>
          <div className="flex gap-2">
            <textarea id="custom-decision" value={custom} disabled={submitting} onChange={(input) => setCustom(input.target.value)} rows={1} aria-describedby={feedback ? "interpreter-feedback" : undefined} placeholder="Try: ask Rohan what broke, offer Sarah concrete terms, or counter Vikram…" className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-3 text-base leading-6 text-text outline-none transition placeholder:text-text-faint focus:border-accent/50 focus:ring-2 focus:ring-accent/15 disabled:cursor-wait disabled:opacity-60" />
            <button type="submit" aria-label="Submit custom decision" disabled={!custom.trim() || submitting} className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl border border-line bg-surface text-accent transition hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-35"><CornerDownLeft className="size-4" /></button>
          </div>
          {feedback && <p id="interpreter-feedback" role="alert" className="mt-2 rounded-xl border border-amber/20 bg-amber/7 px-3 py-2 text-xs leading-5 text-amber">{feedback}</p>}
          {(submitting || aiStatus?.type === "interpreting") && <p className="mt-2 inline-flex items-center gap-2 text-xs text-violet" role="status"><LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" /> Considering the consequences…</p>}
          {aiError && !feedback && <p role="status" className="mt-2 text-xs leading-5 text-amber">{aiError}</p>}
        </form>
      </div>
    </section>
  )
}

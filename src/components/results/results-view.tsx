"use client"

import Link from "next/link"
import { ArrowLeftRight, ArrowRight, Building2, Check, Clock3, Sparkles, UsersRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RestartExperienceButton } from "@/components/experience/restart-experience-button"
import { ShareResultButton } from "@/components/results/share-result-button"
import { founderExperience } from "@/data/experiences/founder-at-22"
import { founderScenario } from "@/data/experiences/founder-at-22/simulation"
import { deriveDecisionStyle, getCriticalTurningPoints } from "@/lib/simulation/actions"
import { resolveEnding } from "@/lib/simulation/endings"
import { formatCurrency } from "@/lib/simulation/engine"
import { getCompanyHealth, getRelationshipStatus, getRunway } from "@/lib/simulation/selectors"
import { useSimulationStore } from "@/store/simulation-store"

const profileLabels = {
  riskTolerance: "Risk tolerance",
  peopleFirst: "People first",
  financialCaution: "Financial caution",
  independence: "Independence",
  longTermThinking: "Long-term thinking",
}

const communityData = {
  totalPlayers: 12_417,
  investor: [
    ["Accepted original investment", 37],
    ["Rejected", 22],
    ["Negotiated", 34],
    ["Other", 7],
  ] as const,
}

export function ResultsView() {
  const playthrough = useSimulationStore((store) => store.playthrough)
  const state = playthrough?.worldState ?? founderScenario.initialState
  const decisions = playthrough?.decisions ?? []
  const ending = founderScenario.endings.find((item) => item.id === playthrough?.endingId) ?? resolveEnding(state, founderScenario.endings)
  const profile = deriveDecisionStyle(decisions)
  const turningPoints = getCriticalTurningPoints(decisions)
  const delayed = playthrough?.resolvedConsequences ?? []
  const investorDecision = decisions.find((decision) => decision.anchorId === "investor")
  const investorComparison = investorDecision?.optionId === "accept-investment" ? "37% who accepted" : investorDecision?.optionId === "reject-investment" ? "22% who rejected" : "34% who negotiated"

  return (
    <main id="main-content" data-page-role="outcome-reflection" className="min-h-dvh overflow-hidden">
      <section className="relative border-b border-line px-5 py-20 sm:px-8 sm:py-28"><div className="absolute left-1/2 top-0 -z-10 h-96 w-[700px] -translate-x-1/2 rounded-full bg-accent/8 blur-[120px]" /><div className="mx-auto max-w-5xl text-center"><p className="eyebrow">Experience complete · Founder at 22 · {playthrough?.turn ?? 0} turns</p><h1 className="mt-5 text-5xl font-semibold tracking-[-0.055em] sm:text-7xl">Your LifeShift</h1><div className="mx-auto mt-8 max-w-3xl rounded-3xl border border-accent/20 bg-accent/6 p-7"><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">{ending.label}</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">{ending.title}</h2><p className="mx-auto mt-4 max-w-2xl leading-7 text-text-muted">{ending.description}</p></div></div></section>

      <section className="px-5 py-20 sm:px-8"><div className="mx-auto max-w-7xl"><div className="mb-10"><p className="eyebrow">Final world state</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">Where your company actually landed</h2></div><dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">{[
        ["Company", state.company.operating ? getCompanyHealth(state) : "Closed"], ["Runway", `${getRunway(state).toFixed(1)} months`], ["Founder equity", `${Math.round(state.company.founderEquity)}%`], ["Team", `${state.company.teamSize} people`], ["Customer trust", `${Math.round(state.metrics.customerTrust)}%`], ["Rohan", getRelationshipStatus(state.relationships.rohanTrust)],
      ].map(([label, value]) => <div key={label} className="panel p-5"><dt className="text-[10px] uppercase tracking-widest text-text-faint">{label}</dt><dd className="metric-number mt-3 text-lg font-semibold capitalize">{value}</dd></div>)}</dl></div></section>

      <section className="border-y border-line bg-ink-soft/50 px-5 py-20 sm:px-8"><div className="mx-auto max-w-7xl"><div className="grid gap-12 lg:grid-cols-[0.68fr_1.32fr]"><div><p className="eyebrow">Your journey</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">The timeline came from your world.</h2><p className="mt-5 leading-7 text-text-muted">Investigation can add a turn. Consequences can return later. None of these labels grade a decision as correct or wrong.</p></div><ol className="space-y-3">{decisions.map((decision, index) => <li key={decision.id} className="panel flex gap-4 p-5"><span className="grid size-8 shrink-0 place-items-center rounded-full border border-accent/30 bg-accent/8 font-mono text-[10px] text-accent">{String(index + 1).padStart(2, "0")}</span><div><p className="text-xs capitalize text-text-faint">{decision.anchorId} · Turn {decision.turn}</p><p className="mt-1 font-medium">{decision.optionLabel}</p>{decision.freeText && <p className="mt-2 text-xs italic text-text-muted">“{decision.freeText}”</p>}</div><Check className="ml-auto size-4 text-success" /></li>)}</ol></div></div></section>

      <section className="px-5 py-20 sm:px-8"><div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2"><div><p className="eyebrow">Critical turning points</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">The decisions with the widest state impact</h2><div className="mt-7 space-y-3">{turningPoints.map((decision) => <article key={decision.id} className="panel p-5"><p className="font-mono text-[9px] uppercase tracking-widest text-violet">Turn {decision.turn} · {decision.anchorId}</p><h3 className="mt-2 font-semibold">{decision.optionLabel}</h3><p className="mt-2 text-xs leading-5 text-text-muted">Changed {decision.effectsApplied.filter((effect) => effect.type !== "flag").length} parts of the simulated world.</p></article>)}</div></div><div><p className="eyebrow !text-amber">Delayed consequences</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">Earlier choices that returned later</h2><div className="mt-7 space-y-3">{delayed.length > 0 ? delayed.map((item) => <article key={item.id} className="rounded-3xl border border-amber/25 bg-amber/7 p-5"><p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-amber"><Clock3 className="size-3.5" /> From {item.sourceDecisionId}</p><h3 className="mt-3 font-semibold">{item.presentation.title}</h3><p className="mt-2 text-xs leading-5 text-text-muted">{item.presentation.narrative}</p><p className="mt-3 text-xs text-amber">Your earlier choice contributed to this later event.</p></article>) : <div className="panel p-6 text-sm leading-6 text-text-muted">No scheduled consequence matured during this playthrough. Some pressure remained latent rather than becoming a visible event.</div>}</div></div></div></section>

      <section className="border-y border-line bg-ink-soft/50 px-5 py-20 sm:px-8"><div className="mx-auto max-w-7xl"><div className="max-w-3xl"><div className="flex items-center gap-3"><ArrowLeftRight className="size-5 text-violet" /><p className="eyebrow !text-violet">Your choice vs original choice</p></div><h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em]">The same pressure. A state-shaped path.</h2><p className="mt-4 leading-7 text-text-muted">Founder at 22 is an <strong className="text-text">Inspired Scenario</strong>. “Original” refers to LifeShift&apos;s canonical scenario timeline, not a real person&apos;s biography.</p></div><div className="mt-12 grid gap-5 lg:grid-cols-2">{founderExperience.originalTimeline.map((original) => { const player = [...decisions].reverse().find((item) => item.anchorId === original.chapterId); return <article key={original.chapterId} className="panel overflow-hidden"><header className="border-b border-line p-5"><p className="eyebrow">{original.title}</p></header><div className="grid sm:grid-cols-2"><div className="border-b border-line p-5 sm:border-b-0 sm:border-r"><p className="font-mono text-[10px] uppercase tracking-widest text-accent">You</p><p className="mt-3 text-sm font-medium leading-6">{player?.optionLabel ?? "No saved choice"}</p></div><div className="p-5"><p className="font-mono text-[10px] uppercase tracking-widest text-violet">Original founder</p><p className="mt-3 text-sm font-medium leading-6">{original.choice}</p></div></div><div className="border-t border-line bg-ink-soft/60 p-5 text-xs leading-6 text-text-muted"><p><span className="font-semibold text-text">Why?</span> {original.why}</p><p className="mt-2"><span className="font-semibold text-text">What happened?</span> {original.outcome}</p></div></article> })}</div></div></section>

      <section className="px-5 py-20 sm:px-8"><div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2"><div className="panel p-6 sm:p-8"><div className="flex items-center gap-3"><Sparkles className="size-5 text-accent" /><div><p className="eyebrow">Your decision style in this LifeShift</p><h2 className="mt-2 text-2xl font-semibold">How this path behaved</h2></div></div><p className="mt-4 text-xs leading-5 text-text-faint">Derived from scenario tags. This is not a psychological or scientific assessment.</p><div className="mt-7 space-y-5">{Object.entries(profile).map(([key, value]) => <div key={key}><div className="mb-2 flex justify-between text-sm"><span className="text-text-muted">{profileLabels[key as keyof typeof profileLabels]}</span><span className="metric-number font-mono">{value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-accent to-violet motion-reduce:transition-none" style={{ width: `${value}%` }} /></div></div>)}</div></div><div className="panel p-6 sm:p-8"><div className="flex items-center gap-3"><UsersRound className="size-5 text-violet" /><div><p className="eyebrow !text-violet">Mock community comparison</p><h2 className="mt-2 text-2xl font-semibold">{communityData.totalPlayers.toLocaleString("en-IN")} players entered</h2></div></div><div className="mt-8 space-y-3">{communityData.investor.map(([label, value]) => <div key={label} className="flex items-center gap-4"><span className="w-40 text-xs text-text-muted sm:w-52">{label}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-violet" style={{ width: `${value}%` }} /></div><span className="w-8 text-right font-mono text-xs">{value}%</span></div>)}</div><div className="mt-8 rounded-2xl border border-violet/20 bg-violet/7 p-5 text-sm leading-6 text-text-muted">Your investor decision aligns with the <strong className="text-text">{investorComparison}</strong>.</div><div className="mt-6 flex items-center gap-2 text-xs text-text-faint"><Building2 className="size-3.5" />Final cash: {formatCurrency(state.company.cash)}</div></div></div></section>

      <section className="border-t border-line px-5 py-20 text-center sm:px-8"><h2 className="text-3xl font-semibold tracking-tight">Would you make the same calls again?</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-text-muted">Restarting clears decisions, flags, events, consequences, and world state.</p><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap"><RestartExperienceButton href="/play/founder-at-22" /><ShareResultButton experienceTitle="Founder at 22" endingTitle={ending.title} /><Button asChild size="lg" variant="secondary"><Link href="/explore">Explore another LifeShift <ArrowRight className="size-4" /></Link></Button></div></section>
    </main>
  )
}
